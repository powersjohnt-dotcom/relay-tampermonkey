// ==UserScript==
// @name         Paragon Case Capture — Team
// @namespace    http://tampermonkey.net/
// @version      1.2
// @updateURL    https://raw.githubusercontent.com/powersjohnt-dotcom/relay-tampermonkey/main/Paragon-Case-Capture-Team.user.js
// @downloadURL  https://raw.githubusercontent.com/powersjohnt-dotcom/relay-tampermonkey/main/Paragon-Case-Capture-Team.user.js
// @description  Captures a Paragon case after you send a reply, so the team can hand it to an AI to parse. Each carrier message and employee response is recorded separately, in order, so reopens show the full back-and-forth. Copy for AI or download JSON. Everything stays in this browser until you copy or download it.
// @author       J.T. Powers
// @match        https://paragon-na.amazon.com/hz/view-case?caseId=*
// @grant        none
// ==/UserScript==

    /*UPDATES:
    12/02/2026: v1.2 (starts minimized): the panel now opens collapsed, showing only the header, so it stays out of the way until you expand it with the + button.
    12/01/2026: v1.1 (reopen tracking): each carrier message and employee response in the thread is now recorded separately, in order, so a reopened case shows the full back-and-forth instead of only the original issue.
    12/01/2026: NEW (v1.0): captures a case after you send a reply - case ID, queue, every labeled field, the carrier's message, the full thread and the reply you sent - and stores it in this browser only. Copy for AI puts an AI-ready text block on the clipboard, or download the JSON. A Capture button grabs the current case on demand, and Export All downloads every capture.
    */

(function() {
    'use strict';

    // Everything stays in this browser's localStorage - nothing is sent
    // anywhere. Copy or download a capture yourself when you want to hand
    // it to an AI.
    var LOG_KEY = 'tmCaseCaptureLog-v1';
    var LOG_MAX = 100;
    var POLL_MS = 500;

    function readLog() {
        try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); } catch (e) { return []; }
    }
    function writeLog(entries) {
        try { localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-LOG_MAX))); } catch (e) {
            try { localStorage.setItem(LOG_KEY, JSON.stringify(entries.slice(-50))); } catch (e2) { console.warn('[Case Capture] Save failed', e2); }
        }
    }

    function caseId() {
        var m = location.href.match(/caseId=([^&]+)/);
        return m ? decodeURIComponent(m[1]) : location.href;
    }

    function readQueueValue() {
        var labels = document.querySelectorAll('.label');
        for (var i = 0; i < labels.length; i++) {
            if (labels[i].textContent.trim().replace(':', '') === 'Queue') {
                var val = labels[i].nextElementSibling;
                if (val) { return val.textContent.trim(); }
            }
        }
        return '';
    }

    // Every labeled field on the case page (Queue, Status, Reason, ...),
    // so the capture carries the case's own metadata, not just the thread.
    function readLabeledFields() {
        var fields = {};
        var labels = document.querySelectorAll('.label');
        for (var i = 0; i < labels.length; i++) {
            var name = labels[i].textContent.trim().replace(/:$/, '');
            if (!name) { continue; }
            var val = labels[i].nextElementSibling;
            var text = val ? val.textContent.trim().replace(/\s+/g, ' ') : '';
            if (text) { fields[name] = text.slice(0, 500); }
        }
        return fields;
    }

    function getCaseTextRaw() {
        var parts = [];
        var corr = document.querySelector('.body_RioZc');
        if (corr && corr.innerText) {
            parts.push(corr.innerText);
        } else {
            var clone = document.body.cloneNode(true);
            clone.querySelectorAll('#tm-case-capture-panel, #tm-main-bar, #tm-tech-bar, #tm-auctions-bar, .tm-switch-tray').forEach(function(n) { n.remove(); });
            if (clone.innerText) { parts.push(clone.innerText.slice(0, 8000)); }
        }
        return parts.join('\n');
    }

    // The carrier's own message, pulled out of the thread text (same
    // extractor the Personal scripts use for suggestions).
    function extractCarrierMessage(full) {
        var flat = (full || '').replace(/\s+/g, ' ');
        var cutAt = function(text) {
            var stops = ['[Company Name:', 'Attachments:', 'View translation', 'From:', 'Related Frequently Asked Questions'];
            var end = text.length;
            stops.forEach(function(s) {
                var j = text.indexOf(s);
                if (j !== -1 && j < end) { end = j; }
            });
            return text.slice(0, end).trim();
        };
        var m;
        m = flat.match(/Describe your issue:\s*(.*?)\s*(?:VRID if applicable:|\[Company Name:)/i);
        if (m && m[1].trim().length >= 20) { return cutAt(m[1].trim()).slice(0, 3000); }
        m = flat.match(/Explain the issue here:\s*(.*?)\s*(?:Related Frequently Asked Questions|\[Company Name:)/i);
        if (m && m[1].trim().length >= 20) { return cutAt(m[1].trim()).slice(0, 3000); }
        var idx = flat.search(/VRID(?:\/Tour\/Block\/Contract ID|#):/i);
        if (idx !== -1) {
            var rest = flat.slice(idx).replace(/^VRID(?:\/Tour\/Block\/Contract ID|#):\s*/i, '');
            var tokens = rest.split(' ');
            var i = 0;
            while (i < tokens.length && /^[A-Za-z0-9\-\/]+$/.test(tokens[i]) && /\d/.test(tokens[i]) && tokens[i].length >= 5) { i++; }
            rest = tokens.slice(i).join(' ').replace(/^Topic \(What's your issue about\?\)\s*:\s*/i, '');
            var msg = cutAt(rest);
            if (msg.length >= 20) { return msg.slice(0, 3000); }
        }
        return '';
    }

    // ---- Reopen tracking (v1.1) ----
    // Split the flat thread text into one entry per message, in order,
    // so a reopened case shows the full back-and-forth: each carrier
    // message (including reopens) and each employee response. The thread
    // is a flat email-style dump, oldest first (your reply is the last
    // entry), so messages are split at "From:" header lines - the marker
    // the carrier extractor already relies on. Text before the first
    // "From:" is the original intake, the carrier's first message. If
    // no "From:" is found at all, the whole thread becomes one carrier
    // entry, and the raw full thread below still carries everything, so
    // a format change degrades to the old behaviour instead of losing
    // data. Each message is capped at 2000 chars and the list at the
    // most recent 50. The sender text is kept on every entry so the AI
    // can judge a message even if the carrier/employee call is wrong.
    function parseThreadMessages(threadText) {
        var text = (threadText || '').replace(/\r\n/g, '\n');
        var out = [];
        function cleanBody(s) {
            var t = String(s || '');
            t = t.replace(/^(From|Sent|To|Subject|Date|Cc|Bcc):[^\n]*\n?/gim, '');
            t = t.replace(/\[Company Name:[^\]]*\]/gi, '');
            t = t.replace(/View translation/gi, '');
            t = t.replace(/Attachments:[^\n]*/gi, '');
            t = t.replace(/\n{3,}/g, '\n\n').trim();
            return t.slice(0, 2000);
        }
        function classify(sender) {
            var s = String(sender || '').toLowerCase();
            if (s.indexOf('amazon.com') !== -1 || s.indexOf('amazon relay') !== -1) { return 'employee'; }
            if (/\b(transfer|transferred|assigned|reopened|resolved|closed)\b/i.test(s)) { return 'system'; }
            return 'carrier';
        }
        var blocks = text.split(/\n(?=From:)/i);
        blocks.forEach(function(block, i) {
            var b = block.trim();
            if (!b) { return; }
            if (i === 0 && !/^From:/i.test(b)) {
                var first = extractCarrierMessage(b);
                var body = first || cleanBody(b);
                if (body) { out.push({ from: 'carrier', sender: '', text: body }); }
                return;
            }
            var nl = b.indexOf('\n');
            var head = nl === -1 ? b : b.slice(0, nl);
            var sender = head.replace(/^From:\s*/i, '').trim();
            var msgBody = cleanBody(nl === -1 ? '' : b.slice(nl + 1));
            if (!msgBody) { return; }
            out.push({ from: classify(sender), sender: sender.slice(0, 120), text: msgBody });
        });
        return out.slice(-50);
    }

    function findKatButton(label) {
        var el = document.querySelector('kat-button[label="' + label + '"] button');
        if (el) { return el; }
        var all = document.querySelectorAll('kat-button button');
        for (var i = 0; i < all.length; i++) {
            if (all[i].textContent.trim() === label) { return all[i]; }
        }
        var btns = document.querySelectorAll('button');
        for (var j = 0; j < btns.length; j++) {
            if (btns[j].textContent.trim() === label) { return btns[j]; }
        }
        return null;
    }

    function buildCapture(replyText) {
        var thread = getCaseTextRaw();
        return {
            caseId: caseId(),
            capturedAt: new Date().toISOString(),
            queue: readQueueValue() || '',
            fields: readLabeledFields(),
            carrierMessage: extractCarrierMessage(thread),
            messages: parseThreadMessages(thread),
            thread: thread.slice(0, 12000),
            replySent: (replyText || '').trim()
        };
    }

    function toAIText(c) {
        var lines = [];
        lines.push('PARAGON CASE CAPTURE');
        lines.push('Case ID: ' + c.caseId);
        lines.push('Captured: ' + c.capturedAt);
        lines.push('Queue: ' + (c.queue || '(unknown)'));
        var names = Object.keys(c.fields || {});
        names.forEach(function(n) { if (n !== 'Queue') { lines.push(n + ': ' + c.fields[n]); } });
        lines.push('');
        lines.push('--- Carrier message ---');
        lines.push(c.carrierMessage || '(not found - see full thread below)');
        lines.push('');
        lines.push('--- Conversation (each message, in order) ---');
        var msgs = c.messages || [];
        if (msgs.length === 0) {
            lines.push('(no separate messages parsed - see full thread below)');
        } else {
            msgs.forEach(function(m, i) {
                var who = m.from === 'employee' ? 'Employee' : m.from === 'system' ? 'System' : 'Carrier';
                var tag = m.sender ? who + ' (' + m.sender + ')' : who;
                lines.push('[' + (i + 1) + '] ' + tag + ': ' + m.text);
            });
        }
        lines.push('');
        lines.push('--- Reply sent ---');
        lines.push(c.replySent || '(not captured)');
        lines.push('');
        lines.push('--- Full case thread ---');
        lines.push(c.thread || '(empty)');
        return lines.join('\n');
    }

    function captureFilename(c) {
        return 'paragon-case-' + c.caseId + '-' + c.capturedAt.slice(0, 10) + '.json';
    }

    function setStatus(text) {
        var el = document.getElementById('tm-capture-status');
        if (el) { el.textContent = text; }
    }

    function saveCapture(c) {
        var log = readLog().filter(function(e) {
            if (e.caseId !== c.caseId || e.replySent !== c.replySent) { return true; }
            return (Date.now() - Date.parse(e.capturedAt || 0)) > 60000;
        });
        log.push(c);
        writeLog(log);
        renderList();
        setStatus('Captured case ' + c.caseId + ' - Copy for AI is ready below.');
        console.log('[Case Capture] Captured case ' + c.caseId);
    }

    function copyText(text, okMsg) {
        function done() { setStatus(okMsg || 'Copied.'); }
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function() { fallbackCopy(text); done(); });
        } else {
            fallbackCopy(text);
            done();
        }
    }
    function fallbackCopy(text) {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (e) { /* clipboard unavailable */ }
        ta.remove();
    }

    function downloadJSON(obj, filename) {
        var blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        setTimeout(function() { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }

    function smallBtn(label, primary) {
        var b = document.createElement('button');
        b.textContent = label;
        Object.assign(b.style, {
            backgroundColor: primary ? '#0066c0' : '#ffffff',
            color: primary ? '#ffffff' : '#333333',
            border: primary ? 'none' : '1px solid #999999',
            borderRadius: '4px',
            padding: '4px 8px',
            fontSize: '11px',
            cursor: 'pointer',
            marginRight: '4px'
        });
        return b;
    }

    function renderList() {
        var list = document.getElementById('tm-capture-list');
        var count = document.getElementById('tm-capture-count');
        if (!list) { return; }
        var log = readLog().slice().reverse();
        if (count) { count.textContent = String(readLog().length); }
        list.innerHTML = '';
        if (log.length === 0) {
            var empty = document.createElement('div');
            empty.textContent = 'No captures yet. Send a reply and one lands here automatically, or use Capture this case.';
            Object.assign(empty.style, { fontSize: '11px', color: '#666666', padding: '4px 0' });
            list.appendChild(empty);
            return;
        }
        log.forEach(function(c) {
            var row = document.createElement('div');
            Object.assign(row.style, { borderTop: '1px solid #e5e5e5', padding: '6px 0' });
            var head = document.createElement('div');
            head.textContent = c.caseId + '  ·  ' + c.capturedAt.slice(0, 19).replace('T', ' ') + (c.queue ? '  ·  ' + c.queue : '');
            Object.assign(head.style, { fontSize: '11px', fontWeight: 'bold', marginBottom: '4px', wordBreak: 'break-all' });
            row.appendChild(head);
            var copyBtn = smallBtn('Copy for AI', true);
            copyBtn.addEventListener('click', function() { copyText(toAIText(c), 'Copied case ' + c.caseId + ' - paste it into your AI.'); });
            row.appendChild(copyBtn);
            var dlBtn = smallBtn('Download JSON', false);
            dlBtn.addEventListener('click', function() { downloadJSON(c, captureFilename(c)); setStatus('Downloaded ' + captureFilename(c) + '.'); });
            row.appendChild(dlBtn);
            list.appendChild(row);
        });
    }

    function buildPanel() {
        if (document.getElementById('tm-case-capture-panel')) { return; }
        var panel = document.createElement('div');
        panel.id = 'tm-case-capture-panel';
        Object.assign(panel.style, {
            position: 'fixed',
            left: '10px',
            bottom: '10px',
            width: '340px',
            maxHeight: '60vh',
            overflowY: 'auto',
            zIndex: '10000',
            backgroundColor: '#ffffff',
            border: '1px solid #cccccc',
            borderRadius: '6px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.25)',
            padding: '8px 10px',
            fontSize: '12px',
            fontFamily: 'sans-serif',
            color: '#222222',
            boxSizing: 'border-box'
        });

        var header = document.createElement('div');
        Object.assign(header.style, { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' });
        var title = document.createElement('span');
        title.textContent = 'Case Capture';
        Object.assign(title.style, { fontWeight: 'bold', fontSize: '13px' });
        header.appendChild(title);
        var right = document.createElement('span');
        var count = document.createElement('span');
        count.id = 'tm-capture-count';
        count.textContent = '0';
        Object.assign(count.style, { backgroundColor: '#0066c0', color: '#ffffff', borderRadius: '10px', padding: '1px 7px', fontSize: '11px', marginRight: '6px' });
        right.appendChild(count);
        var toggle = document.createElement('button');
        toggle.textContent = '–';
        Object.assign(toggle.style, { border: '1px solid #999999', backgroundColor: '#ffffff', borderRadius: '4px', width: '22px', height: '22px', cursor: 'pointer', fontSize: '12px', lineHeight: '1' });
        right.appendChild(toggle);
        header.appendChild(right);
        panel.appendChild(header);

        var body = document.createElement('div');
        body.id = 'tm-capture-body';
        panel.appendChild(body);

        var current = document.createElement('div');
        current.id = 'tm-capture-current';
        Object.assign(current.style, { fontSize: '11px', color: '#555555', marginBottom: '4px', wordBreak: 'break-all' });
        body.appendChild(current);

        var status = document.createElement('div');
        status.id = 'tm-capture-status';
        status.textContent = 'Ready. Captures automatically after you send a reply.';
        Object.assign(status.style, { fontSize: '11px', color: '#555555', marginBottom: '6px' });
        body.appendChild(status);

        var manualBtn = smallBtn('Capture this case', true);
        manualBtn.addEventListener('click', function() {
            var ta = document.querySelector('textarea');
            saveCapture(buildCapture(ta ? ta.value : ''));
        });
        body.appendChild(manualBtn);

        var list = document.createElement('div');
        list.id = 'tm-capture-list';
        Object.assign(list.style, { marginTop: '6px' });
        body.appendChild(list);

        var footer = document.createElement('div');
        Object.assign(footer.style, { marginTop: '8px', borderTop: '1px solid #e5e5e5', paddingTop: '6px' });
        var exportBtn = smallBtn('Export All (JSON)', false);
        exportBtn.addEventListener('click', function() {
            var log = readLog();
            if (log.length === 0) { setStatus('Nothing to export yet.'); return; }
            downloadJSON(log, 'paragon-case-captures-' + new Date().toISOString().slice(0, 10) + '.json');
            setStatus('Exported ' + log.length + ' capture(s).');
        });
        footer.appendChild(exportBtn);
        var clearBtn = smallBtn('Clear All', false);
        clearBtn.addEventListener('click', function() {
            if (!window.confirm('Clear all ' + readLog().length + ' captured case(s)? This cannot be undone.')) { return; }
            writeLog([]);
            renderList();
            setStatus('Cleared.');
        });
        footer.appendChild(clearBtn);
        body.appendChild(footer);

        toggle.addEventListener('click', function() {
            var hidden = body.style.display === 'none';
            body.style.display = hidden ? '' : 'none';
            toggle.textContent = hidden ? '–' : '+';
        });

        // Start minimized: header only, expand with the + button.
        body.style.display = 'none';
        toggle.textContent = '+';

        document.body.appendChild(panel);
        renderList();
    }

    // Auto-capture: the moment Send is clicked, grab everything - the
    // reply is still in the composer, so snapshot it now along with the
    // whole case.
    function watchSendButton() {
        setInterval(function() {
            var sendBtn = findKatButton('Send');
            if (sendBtn && !sendBtn.__captureTracked) {
                sendBtn.__captureTracked = true;
                sendBtn.addEventListener('click', function() {
                    var ta = document.querySelector('textarea');
                    saveCapture(buildCapture(ta ? ta.value : ''));
                });
            }
        }, POLL_MS);
    }

    function tickCurrentCase() {
        var el = document.getElementById('tm-capture-current');
        if (el) { el.textContent = 'Current case: ' + caseId(); }
    }

    buildPanel();
    renderList();
    watchSendButton();
    tickCurrentCase();
    setInterval(tickCurrentCase, 1000);
    console.log('[Case Capture] Ready - captures automatically after you send a reply.');
})();
