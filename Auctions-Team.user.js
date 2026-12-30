// ==UserScript==
// @name         Amazon Relay Responses RFA Auctions Support — Team
// @namespace    http://tampermonkey.net/
// @version      2.14
// @updateURL    https://raw.githubusercontent.com/powersjohnt-dotcom/relay-tampermonkey/main/Auctions-Team.user.js
// @downloadURL  https://raw.githubusercontent.com/powersjohnt-dotcom/relay-tampermonkey/main/Auctions-Team.user.js
// @description  Automatically inserts responses for Relay Auctions Support issues
// @author       Sheshu Venugopal
// @match        https://paragon-na.amazon.com/hz/view-case?caseId=*
// @grant        none
// ==/UserScript==

    /*UPDATES:
    12/30/2026: Switch buttons now also attach into the new RCM bar, so RCM responses are one switch away (v2.14).
    12/29/2026: Signature loading now retries until the initials and winter notices are verified in the signature box, and Review waits for that check instead of running on a fixed timer (v2.13).
    12/09/2026: In-transit reply rewritten (v2.12): the In-Transit reply now uses the new transit-time, delay-report, callback and performance-dispute guidance, and the Trip Completion timestamp steps are removed.
    12/09/2026: More Information response (v2.11): the Support Center and Learning Center links now point to relay.amazon.com instead of relay.amazon.ca.
    12/08/2026: Removed the Suspended reply button; suspension appeals now go through the Transfer to Suspension Appeals button (v2.10).
    12/03/2026: Added mercedtu / MT to the signature login and initials lists (v2.9). The script now runs with @grant none, the same as Tech, so it executes directly in the page context.
    12/02/2026: Reply buttons now set the case status themselves (v2.8): a normal reply button marks the case Resolved when clicked, and a transfer button marks it Work-in-Progress - the automatic resolve after the reply locks is gone, so it can no longer overwrite a transfer. A reply typed by hand with no button no longer changes the status.
    12/02/2026: Transfer status fix (v2.7): the Work-in-Progress radio is found by its label text, not its value - the label reads 'Work-in-Progress' with hyphens, so the first build's value lookup never matched and the status never flipped.
    12/02/2026: Transfer buttons now set the case to Work-in-Progress instead of Resolved (v2.7): the status flips when a transfer button is clicked and is set again once the transfer runs, so the receiving queue sees the case as still open. Clicking another button or closing the reply without sending puts it back to Resolved.
    12/01/2026: signature (v2.5).
    12/01/2026: Transfer buttons are now violet instead of teal, so the TRANSFERS row is clearly distinct from the AUCTIONS row (v2.4).
    12/01/2026: Transfer buttons now sit in their own TRANSFERS group below the AUCTIONS buttons, in the same teal as the Support and Tech transfer groups (v2.3).
    11/28/2026: Transfer buttons (v2.2): 11 new buttons, one per destination queue, each inserting the transfer reply and running the transfer automatically after Send, plus the prepared Payment Support message (no button yet - not transferrable).
    11/26/2026: New 'Outside of Scope' button (v1.9): sends the out-of-scope escalation reply.
    11/25/2026: Switch tray self-heals + gap above switches (v1.7, per J.T.): the v1.6 in-flow fix did not land because the tray in each bar is created by the OTHER two scripts, and its style was only set at creation - so an older script could leave an absolute tray behind. The in-flow style is now re-asserted on every 1-second tick, clearing any absolute positioning, so mixed-version installs heal within a second. Plus a 10px gap above the tray and the Back button, so the switches sit visibly clear of the bottom row. All three updates must be installed and the page reloaded. Support-Team v2.33 and Tech-Team v3.40 carry the same fix. Personal is untouched. v1.6 is untouched as the fallback.
    11/25/2026: Switch tray + Back button no longer overlay (v1.6, per J.T.): the bottom-right switch tray and the Back button were absolutely positioned over the bar, so they could cover the last row's buttons. Both are now in-flow flex rows at the bottom-right - the tray right-aligns its buttons, the Back button uses order 99 so it still renders last. Same spot on screen, nothing can sit on top of a button now. Support-Team v2.32 and Tech-Team v3.39 carry the same fix. Personal is untouched. v1.5 is untouched as the fallback.
    11/24/2026: Updated RFA responses (v1.5, per J.T.): 8 new buttons from the team's updated responses (App Issue, Wrong Driver Type, In-Transit, Contract ID, Overlapping, (Missing/Wrong) Trailer, Cancelled Loads, Load Board WIP) and 8 updated texts - Awarded Contract and Renewal rewritten (Renewal is now the short review-request form, not the renewal-offer explainer), Payment/Performance/Update Assets gain the queue preamble, More Information asks for Contract IDs and links to .ca, the follow-ups gain the contract bullet. Button labels follow the team's file (More Info is now More Information, Cancellations is now Cancellations/Rejections). One team typo fixed ("extension request of contact" to "of contract"). Also the Nov 21 Error 1 signature fix (try/catch around the signature click, fill scheduled regardless) - Auctions never got it. Personal v1.7 carries the same buttons/responses plus suggestion keywords for the new buttons. v1.4 is untouched as the fallback.
    11/17/2026: Winter weather signature block (1.3, per J.T.): US + Canadian notices with Relay Learning links, added to the signature.
    11/10/2026: TEAM VERSION (per J.T.): this is the plain team build - the v1.2 code exactly as it was, with NO suggestion feature and NO case logging or data collection of any kind. @name is now "... — Team" and the file is named Auctions-Team-v1.2.user.js so it cannot be confused with J.T.'s personal build (Auctions-JT-Personal-v1.5.user.js, which has the suggestion + logging). The code below is byte-identical to v1.2 apart from this label: anyone already running v1.2 does NOT need to reinstall. Do NOT install this alongside the Personal Auctions script - they would build two bars on the same queue.
    11/04/2026: Full 3-way switch (v1.2, per J.T.): Auctions now joins the Support/Tech switch system — same sticky full-width bar, same bottom-right switch tray and back button, same override rules (text-only, skip lock-case). Bar chrome unified; buttons, responses and signature unchanged. Dropdown mappings unchanged — that work is still to come.
    11/04/2026: Queue gate (v1.1, per J.T.): same gate as the Support/Tech
    scripts — the bar now only builds when the case Queue is
    relay-auctions-suppport@amazon.com (spelling as shown on the case,
    with the triple-p "suppport"). Polls up to 15 seconds; otherwise it
    stays silent, so it can stay enabled alongside the other scripts
    without showing on their queues. Also stops the old lock-check from
    re-calling init() on a non-matching queue, which could duplicate
    the bar.
    */

(function() {
    'use strict';

    // Configuration object
    const config = {
        buttonGroups: [
            {
                name: 'AUCTIONS',
                backgroundColor: '#1a8a8a',
                hoverColor: '#136b6b',
                labelColor: '#1a8a8a',
                buttons: [
                    { id: 'appIssue', text: 'App Issue' },
                    { id: 'canada', text: 'Canada' },
                    { id: 'deniedBid', text: 'Denied Bid' },
                    { id: 'renewal', text: 'Renewal/Extend' },
                    { id: 'updateAssets', text: 'Update Assets' },
                    { id: 'wrongDriverType', text: 'Wrong Driver Type' },
                    { id: 'cancellations', text: 'Cancellations/Rejections' },
                    { id: 'untendered', text: 'Untendered Contracts' },
                    { id: 'performance', text: 'Performance' },
                    { id: 'payment', text: 'Payment' },
                    { id: 'cancellationFollowup', text: 'Cancel Follow-up' },
                    { id: 'tenderedFollowup', text: 'Tendered Follow-up' },
                    { id: 'awardedContract', text: 'Awarded Contract' },
                    { id: 'moreinfo', text: 'More Information' },
                    { id: 'inTransit', text: 'In-Transit' },
                    { id: 'contractId', text: 'Contract ID' },
                    { id: 'overlapping', text: 'Overlapping' },
                    { id: 'missingWrongTrailer', text: '(Missing/Wrong) Trailer' },
                    { id: 'cancelledLoads', text: 'Cancelled Loads' },
                    { id: 'loadBoardWip', text: 'Load Board WIP' },
                    { id: 'outsideOfScope', text: 'Outside of Scope' }
                ]
            },
            {
                name: 'TRANSFERS',
                backgroundColor: '#6d28d9',
                hoverColor: '#5b21b6',
                labelColor: '#6d28d9',
                buttons: [
                    { id: 'xferTripDisputes', text: 'Transfer to Trip Completion Dispute' },
                    { id: 'xferDriverVerification', text: 'Transfer to Driver Verification' },
                    { id: 'xferAppPortal', text: 'Transfer to App & Web Portal' },
                    { id: 'xferContracts', text: 'Transfer to Contracts' },
                    { id: 'xferInsurance', text: 'Transfer to Insurance' },
                    { id: 'xferAssets', text: 'Transfer to Assets' },
                    { id: 'xferSiteEscalations', text: 'Transfer to Site Escalations' },
                    { id: 'xferDriverAssignment', text: 'Transfer to Driver Assignment' },
                    { id: 'xferSafetyRewards', text: 'Transfer to Safety Rewards' },
                    { id: 'xferSuspensionAppeals', text: 'Transfer to Suspension Appeals' },
                    { id: 'xferAccountVerification', text: 'Transfer to Account Verification' }
                ]
            }
        ],
        buttonStyle: {
            backgroundColor: '#1a8a8a',
            hoverColor: '#136b6b',
            textColor: 'white',
            padding: '5px 10px',
            borderRadius: '4px',
            margin: '0',
            fontSize: '12px'
        },
        containerStyle: {
            position: 'sticky',
            top: '0',
            left: '0',
            right: '0',
            width: '100%',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            justifyContent: 'space-evenly',
            minHeight: '154px',
            zIndex: '9999',
            backgroundColor: 'rgba(255, 255, 255, 0.95)',
            padding: '3px',
            borderRadius: '4px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }
    };

    // Response templates
    const responses = {
        appIssue: `Dear Carrier,

Thank you for reaching out. This queue is designated for Relay Auctions support, which handles requests such as contract cancellations, missing VRIDs from awarded contracts, right-sizing contracts, incorrect configuration reports, and contract extensions.

Please follow the below steps if you are facing issues with the app:

1. Swipe/close the app completely and then restart it
2. Restart the device
3. Ensure you have the app updated.
4. Ensure that you have a device with the proper operative system:
a. If Android, must have at least Android 7 or higher version. The latest is Android OS 11.
b. If iPhone, must have at least iOS 9 or higher version. The latest is iOS 14.
If possible, please ensure you share the problem through “Give Feedback” option within the app
selecting “Relay App” and sharing the issue.

If you continue to have issues with the app or website, please navigate to Relay Support Center and create a case under the Topic: Relay App & Web Portal Tech Support.`,

        canada: `Dear Carrier,

Thank you for reaching out.

This queue supports US-based operations. For all Canada-related inquiries, please reach out to rpm-canada@amazon.com for further assistance.

Thank you for your continued partnership with Relay.

For additional support, please visit the Relay Support Center at: https://relay.amazon.ca/cases/sc/help

For additional resources, please visit the Relay Learning Center at: https://relay.amazon.ca/cases/sc/learning`,

        deniedBid: `Dear Carrier,
Those contracts are currently undergoing adjustments and are not designated for public auction at this time. While they may still appear in the system, they are not active listings. Please feel free to continue placing bids on other available opportunities.`,

        renewal: `Dear Carrier,

Thank you for reaching out regarding your extension request of contract: (insert contract).

We have received your request and are currently reviewing it. Our team is working to process this as quickly as possible, and we will follow up with a resolution shortly.

If you have any additional details or questions in the meantime, please reply to this case or visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay.`,

        updateAssets: `Dear Carrier,

Thank you for reaching out. This queue is designated for Relay Auctions support, which handles requests such as contract cancellations, missing VRIDs from awarded contracts, right-sizing contracts, incorrect configuration reports, and contract extensions.


Add any equipment you plan to use for Amazon loads that’s not already listed in your Assets page.
You’ll get an email if you need to provide additional documentation about any of your listed assets.
This course will cover asset import and verification, as well as gate rejections from unverified equipment:
Managing Assets with Amazon Relay:
https://relay.amazon.com/cases/sc/help/search/details?detailProps=JTdCJTIydHlwZSUyMiUzQSUyMkNPVVJTRSUyMiUyQyUyMmlkJTIyJTNBJTIyMzI1YmIyZTItNTJhYS00MGU1LWIyMzMtOGNhNTA3NWI4M2Q4JTIyJTdE
For issues  related to Assets, please navigate to Relay Support Center and create a case  under the Topic: Asset Edit.`,

        wrongDriverType: `Dear Carrier,

Thank you for reaching out regarding your wrong driver type request for contract(s) (insert contract).

We have received your request and are currently reviewing it. Our team is working to process this as quickly as possible, and we will follow up with a resolution shortly.

If you have any additional details or questions in the meantime, please reply to this case or visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay.`,

        cancellations: `Dear Carrier,

Thank you for reaching out regarding your cancellation request for contract(s) (insert contract).

We have received your request and are currently reviewing it. Our team is working to process this as quickly as possible, and we will follow up with a resolution shortly.

If you have any additional details or questions in the meantime, please reply to this case or visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay.`,

        untendered: `Dear Carrier,

Thank you for reaching out regarding your untendered contract: (insert contract).

We have received your request and are currently reviewing it. Our team is working to process this as quickly as possible, and we will follow up with a resolution shortly.

If you have any additional details or questions in the meantime, please reply to this case or visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay.`,

        performance: `Dear Carrier,

Thank you for reaching out. This queue is designated for Relay Auctions support, which handles requests such as contract cancellations, missing VRIDs from awarded contracts, right-sizing contracts, incorrect configuration reports, and contract extensions.

If you believe your performance score was impacted unfairly, you may submit performance disputes for individual VRIDs by navigating to the Performance page and clicking the Dispute button next to the applicable Tour ID/ VRID. You must submit within 14 days of load completion and provide objective proof as to why the issue was not carrier-controllable.
The performance dispute team will review and decide whether or not to approve that the issue was not carrier controllable. Carriers may appeal a performance dispute one time if they don’t agree with the initial result by replying on the same case.

For additional training on Performance Disputes :
https://relay.amazon.com/cases/sc/help/search/details?detailProps=JTdCJTIydHlwZSUyMiUzQSUyMkNPVVJTRSUyMiUyQyUyMmlkJTIyJTNBJTIyZjI0YzMwNTYtOWJkMi00ZmUxLThkOGMtMWM2MmFiYjUxNmE2JTIyJTdE
If you have any additional details or questions in the meantime, please reply to this case or visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay.`,

        payment: `Dear Carrier,

Thank you for reaching out. This queue is designated for Relay Auctions support, which handles requests such as contract cancellations, missing VRIDs from awarded contracts, right-sizing contracts, incorrect configuration reports, and contract extensions.

Please file a payment dispute through the Relay portal and follow below steps:
Go to Relay > Payments > File a dispute > Continue to file a dispute (from dialog box) > Select number of items or loads from invoice > Proceed to dispute.
If you want to add the “Missing item”
Go to Relay > Payments > Missing Item > Load > Enter Load Id > Add to dispute.
Once you file a dispute, please follow-up with prelay@amazon.com.
If you have any additional details or questions in the meantime, please reply to this case or visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay.`,

        cancellationFollowup: `Dear Carrier,

Thank you for your patience and we apologize for the delayed response.

Your contracts have been CANCELLED:

- (insert contract)

These changes should reflect in your account shortly. If you do not see the update within 24 hours, please reply to this case and we will investigate further.

For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay`,

        tenderedFollowup: `Dear Carrier,

Thank you for your patience and we apologize for the delayed response.

Your contracts have been TENDERED:

- (insert contract)

These changes should reflect in your account shortly. If you do not see the update within 24 hours, please reply to this case and we will investigate further.

For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

Thanks for continuing to haul with Relay`,

        awardedContract: `Dear Carrier,

We'd like to help clarify the contract confirmation process for awarded auctions:

How awarded contracts are confirmed:

Email notification — Once your company is awarded a contract, your Primary Admin receives an email with the contract details.
Contracts page — The awarded contract will appear on your "Contracts" page under "Upcoming Contracts" in your Relay account.
Acceptance window — Once you receive the notification email, your company has 3 hours to accept or reject the contract. If no action is taken within 3 hours, the contract is automatically rejected.
Contract activation — Once accepted, the contract status changes to ACTIVE and loads will begin tendering per the contract schedule.

Regarding your specific contracts:

If you were awarded these contracts but do not see them on your Contracts page, it's possible that:

- The 3-hour acceptance window may have passed without action, resulting in automatic rejection
- There may be a system delay in contract assignment

For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

For additional resources, please visit the Relay Learning Center at: https://relay.amazon.com/cases/sc/learning

Thanks for continuing to haul with Relay.`,

        moreinfo: `Dear Carrier,

Thanks for reaching out.

Could you please share any screenshot(s), Contract IDs, and more details of the issue faced so that we can investigate further.

Thank you for your continued partnership with Relay.

For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

For additional resources, please visit the Relay Learning Center at: https://relay.amazon.com/cases/sc/learning`,

        inTransit: `Dear Valued Carrier,

Thank you for reaching out. This queue is designated for Relay Auctions support, which handles requests such as contract cancellations, missing VRIDs from awarded contracts, right-sizing contracts, incorrect configuration reports, and contract extensions.

Actual transit time may differ from the planned transit time due to traffic patterns. To report an in-transit delay Go to Trips > In Transit, and then click on the trip that is delayed. Click Report delay, and fill in the form with the new ETA and the reason for the delay.

If you need live assistance with an active load, you can also request a callback directly through the Relay app by following these steps:

Open the Relay Mobile App
Navigate to the load in question
Select "Request a call back" to connect with our live operations team

If your performance score is impacted by what you believe to be an incorrect transit time please file a performance dispute by navigating to the Performance page and clicking the Dispute button next to the applicable Tour ID/ VRID.

If a load does not reflect on your Performance tab, for "last 6 active weeks" or "weekly" then it is not impacting your Relay Performance Score.

Relay Assistant for In-Transit Trips: https://relay.amazon.com/learning?filterCriteria=Relay%20Assistant%3A%20Trip%20Support&openCourse=4eb24a0b-6896-4d50-8dee-5c4451b93841&ref=owp_nav_learning_center
For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

For additional resources, please visit the Relay Learning Center at: https://relay.amazon.com/cases/sc/learning

Thanks for continuing to haul with Relay!`,

        contractId: `Dear Carrier,

We'd like to look into this for you. To help us investigate and locate the contracts in question, could you please provide the following:

Please provide CONTRACT ID(s)

This information will allow us to verify the award status and determine why the contracts may not be appearing in your Relay account.

Thanks for continuing to haul with Relay!

For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

For additional resources, please visit the Relay Learning Center at: https://relay.amazon.com/cases/sc/learning`,

        overlapping: `Dear Valued Carrier,

We understand your concern about multiple loads being assigned on the same day. To clarify how contract load frequency works:

Contracts state "up to X loads per week." This means loads may be distributed in any combination throughout the week — for example, all loads could be assigned on the same day, or spread across multiple days.
As the contract holder, your company is expected to be able to cover the load volume you signed up for, regardless of how the loads are distributed within the week.
If you are unable to cover the assigned loads, we recommend the following:

Reject the VRID(s) you cannot fulfill as soon as possible so they can be re-tendered.
Request a contract cancellation if the overall volume or scheduling no longer works for your operation. You can submit that request through this queue.
We appreciate your proactive communication. Please let us know if you would like to proceed with a contract cancellation or if you have any additional questions.

For additional support, please visit the Relay Support Center at: https://relay.amazon.com/cases/sc/help

For additional resources, please visit the Relay Learning Center at: https://relay.amazon.com/cases/sc/learning

Thanks for continuing to haul with Relay!`,

        missingWrongTrailer: `Dear Carrier,

We understand the frustration caused by consecutive cancellations, especially when your trailers are being provided on time. We are looking into the cancellations and will work to determine the root cause.

Regarding Your (Missing/Wrong) Trailer Escalation

Please email the following team directly so they can investigate and locate your equipment:

Email: 3p-priority-empty-trailers@amazon.com

This team handles third-party trailer misuse and missing equipment cases and will be able to assist with tracking down your trailer.

Additionally, if you experience any future instances where the site attaches an Amazon (AZNG) trailer instead of using your trailer pool, you can contact the same team using this adjusted subject format:

Subject Line Format: 3P1W[(SCAC)][(SITE)](Missing/Wrong) Trailer Attached
Thanks for continuing to haul with Relay.`,

        cancelledLoads: `Dear Carrier,

We understand this can be frustrating, especially with an active contract in place. Load cancellations on dedicated contracts are driven by network need — meaning that volume on a given lane may fluctuate from week to week based on demand at the origin and destination sites. While your contract remains active through January, the number of loads tendered each week may vary depending on current network requirements.

Here is what you can expect going forward:

- Loads will continue to be tendered as network demand requires. Some weeks may have higher volume than others.
- Your contract status is not affected by these cancellations — your lane and equipment assignment remain in place.
- If volume consistently does not meet expectations, we recommend reaching out so we can review the lane activity with the planning team.
We appreciate your flexibility and commitment to hauling on this lane. If you have additional questions or concerns, please do not hesitate to reply to this case.

Thanks for continuing to haul with Relay.`,

        loadBoardWip: `Hello,

Thank you for your patience while we worked on the recent technical issue that affected the Relay Load Board.

The issue is now resolved, and the Load Board should be working normally again. Any auctions affected by the disruption have been reposted, so your company can view and bid on available loads as usual.

If your team is still having trouble with the Load Board, we recommend these steps:

- Refresh your browser or sign out of Relay and sign back in.
- Clear your browser cache, or try a different browser.
- If the issue continues, open a case through the Relay Support Center: relay.amazon.com/cases/sc/help
We're sorry for any inconvenience this caused, and we appreciate your understanding.

Thanks for continuing to haul with Relay,

The Amazon Relay team`,
        outsideOfScope: `Dear Valued Carrier,

Thank you for contacting us. We understand this matter is important to your company's operations. We have escalated it to the appropriate team for further review.

We will follow up with you once we receive an update. In the meantime, if you have more questions or concerns, or any documentation that would help support this issue, please reply to this email.

Thanks for continuing to haul with Relay!`,
        xferTripDisputes: `Dear Valued Carrier,

We are transferring your case to the Trip Completion Dispute team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Relay Trip Completion Status Dispute

Thank you for continuing to haul with Relay!`,
        xferDriverVerification: `Dear Valued Carrier,

We are transferring your case to the Driver Verification team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Relay Driver Verification Dispute

Thank you for continuing to haul with Relay!`,
        xferAppPortal: `Dear Valued Carrier,

We are transferring your case to the App & Web Portal team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Relay App & Web Portal Tech Support

Thank you for continuing to haul with Relay!`,
        xferContracts: `Dear Valued Carrier,

We are transferring your case to the Contracts team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Short-Term Contracts

Thank you for continuing to haul with Relay!`,
        xferInsurance: `Dear Valued Carrier,

We are transferring your case to the Insurance team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Insurance Compliance

Thank you for continuing to haul with Relay!`,
        xferAssets: `Dear Valued Carrier,

We are transferring your case to the Assets team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Asset Edit

Thank you for continuing to haul with Relay!`,
        xferSiteEscalations: `Dear Valued Carrier,

We are transferring your case to the Site Escalations team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Site Escalations

Thank you for continuing to haul with Relay!`,
        xferDriverAssignment: `Dear Valued Carrier,

We are transferring your case to the Driver Assignment team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Relay Driver Assignment Support

Thank you for continuing to haul with Relay!`,
        xferSafetyRewards: `Dear Valued Carrier,

We are transferring your case to the Safety Rewards team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on the "Rewards" button on the left side of the screen.

Thank you for continuing to haul with Relay!`,
        xferSuspensionAppeals: `Dear Valued Carrier,

We are transferring your case to the team that handles suspension appeals so they can review your appeal.

You don't need to do anything else. They will pick up this same case.

Thank you for continuing to haul with Relay!`,
        xferAccountVerification: `Dear Valued Carrier,

We are transferring your case to the Account Verification team so they can help you with this issue.

You don't need to do anything else. They will pick up this same case.

Thank you for continuing to haul with Relay!`,
        xferPaymentSupport: `Dear Valued Carrier,

We are transferring your case to the Payment Support team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Relay Payment Support

Thank you for continuing to haul with Relay!`,
    };


    // Create and insert response
    const insertResponse = (response) => {
        const textArea = document.querySelector('textarea');
        if (textArea) {
            textArea.value = response;
            textArea.dispatchEvent(new Event('input', { bubbles: true }));
            textArea.style.height = "1px";
            setTimeout(function(){
                textArea.style.height = textArea.scrollHeight + "px";
            }, 500);
        }
    };

    // Edit signature
    const loginID = ["sheshuv", "proskeal", "jxpowers", "chmnnin", "kiranmst", "kanellye", "chroscoe", "teewoma", "joswyatt", "legoodm", "isaispen", "wilsojel", "vkandu", "vaishgch", "tnadas", "marybixl", "mercedtu", "booxford"]
    const initials = ["-SV", "-AP", "-JP", "-CM", "-KM", "-NK", "-RR", "-TEW", "-TW", "-LG", "-Zay", "-JW", "-VK", "-VS", "-TD", "MB", "MT", "-BO"]

    // Winter weather signature (11/17/2026, per J.T.): both notices in every signature - the case data has no reliable US/Canada signal, so each carrier reads their own section. Plain-text signature box, so links sit in parentheses next to the words (email clients make them clickable).
    const winterBlockUS = 'Attention Carriers — With winter weather approaching, preparation for challenging driving conditions is essential. We have several resources on Relay Learning Center, including Winter Weather Driving (https://relay.amazon.com/learning/all-resources?filterCriteria=winter) training, mechanical maintenance trainings found under the "Maintenance Category" (https://relay.amazon.com/learning/home) and The 90-Second Garage series (https://relay.amazon.com/learning/all-resources?filterCriteria=90-second), which has been expanded to include quick tips on vehicle inspections and basic mechanical fixes. Be sure to take advantage of available Deals and Discounts (https://relay.amazon.com/rewards/value-added-service) to maintain a healthy fleet and perform thorough pre-trip and post-trip vehicle inspections. Stay safe this season!';
    const winterBlockCA = 'Attention Carriers — With winter weather approaching, preparation for challenging driving conditions is essential. We have several resources on Relay Learning Centre, including Winter Weather Driving (https://relay.amazon.ca/learning/all-resources?filterCriteria=winter) training, mechanical maintenance trainings found under the "Maintenance Category" (https://relay.amazon.ca/learning/all-resources?filterCriteria=maintenance) and the 90-Second Garage (https://relay.amazon.ca/learning/all-resources?filterCriteria=garage) series, which has been expanded to include quick tips on vehicle inspections and basic mechanical fixes. Be sure to perform thorough pre-trip and post-trip vehicle inspections. Stay safe this season!';
    var signaturePromise = null;
    function EditSignature() {
        if (signaturePromise) return signaturePromise;
        signaturePromise = new Promise(function(resolve) {
            var attempts = 0;
            var toggleClicked = false;
            function desiredSignature() {
                var userEl = document.getElementsByClassName("text_hF6BH")[0];
                if (!userEl || !userEl.children[0]) return null;
                var parts = userEl.children[0].textContent.split("User: ");
                if (parts.length < 2) return null;
                var navListuserName = parts[1].split("Tenant: ")[0].trim();
                var userName = loginID.indexOf(navListuserName);
                if (userName < 0 || !initials[userName]) return null;
                return initials[userName] + "\r\nRelay Auctions Support (RFA)\r\n\r\nUS Carriers:\r\n" + winterBlockUS + "\r\n\r\nCanadian Carriers:\r\n" + winterBlockCA;
            }
            function signatureIsReady(box, desired) {
                return !!(box && desired && box.value.indexOf(desired.split("\r\n")[0]) === 0 && box.value.includes("US Carriers:") && box.value.includes(winterBlockUS) && box.value.includes("Canadian Carriers:") && box.value.includes(winterBlockCA));
            }
            function finish(ready) {
                signaturePromise = null;
                if (ready) console.log("[Auctions script] Signature verified: initials and winter notices are loaded.");
                else console.warn("[Auctions script] Signature could not be verified after retries; Review was not auto-clicked so the Paragon default signature is not sent by mistake.");
                resolve(ready);
            }
            function attempt() {
                attempts++;
                var desired = desiredSignature();
                var signatureBox = document.getElementsByClassName("shadow-none")[1];
                if (signatureIsReady(signatureBox, desired)) return finish(true);
                if (signatureBox && desired) {
                    signatureBox.value = desired;
                    signatureBox.dispatchEvent(new Event('input', { bubbles: true }));
                    signatureBox.dispatchEvent(new Event('change', { bubbles: true }));
                    signatureBox.style.height = "1px";
                    signatureBox.style.height = signatureBox.scrollHeight + "px";
                    setTimeout(function() {
                        if (signatureIsReady(document.getElementsByClassName("shadow-none")[1], desired)) finish(true);
                        else if (attempts < 40) attempt();
                        else finish(false);
                    }, 300);
                    return;
                }
                if (!toggleClicked) {
                    var signatureButton = document.querySelectorAll('[class="email-button py-0 selected"]')[0];
                    if (signatureButton && !signatureButton.textContent.includes("Discard")) {
                        try { signatureButton.click(); toggleClicked = true; }
                        catch (e) { console.log("[Auctions script] EditSignature: signature toggle click failed, retrying. Error: " + (e && e.message ? e.message : e)); }
                    }
                }
                if (attempts < 40) setTimeout(attempt, 500);
                else finish(false);
            }
            attempt();
        });
        return signaturePromise;
    }

// ==== TRANSFER-ON-SEND ====
// A TRANSFERS button click arms a transfer; the transfer itself runs
// automatically right after the agent clicks Send on the review preview.
// The script NEVER clicks Send itself - the agent always reviews first.
// Discarding the reply, or clicking another button, drops the armed
// transfer. Any failed or timed-out step aborts and logs with a
// [Transfers] prefix - never retried blindly, never sent to the
// wrong queue. Send completion is the REVIEW YOUR REPLY preview
// closing - a Send button can persist on the page after the send
// (proven live Nov 24 on case 23584543611). Selectors are role +
// visible text, mirroring the
// existing Review-button finder (live inspection could not see raw HTML).
var TRANSFER_CFG = { pollMs: 250, sendWaitMs: 20000, stepWaitMs: 10000, queueWaitMs: 30000 };
    var TRANSFER_DESTINATIONS = {
        xferTripDisputes: { search: 'relay-tripstatus-disputes@amazon.com', option: 'relay-tripstatus-disputes@amazon.com' },
        xferDriverVerification: { search: 'Relay-driver-verification-checks@amazon.com', option: 'relay-driver-verification-checks' },
        xferAppPortal: { search: 'relay-feedback@amazon.com', option: 'relay-feedback@amazon.com' },
        xferContracts: { search: 'rcm-support@amazon.com', option: 'rcm-support@amazon.com' },
        xferInsurance: { search: 'nastinsuranceparagoninbox@amazon.com', option: 'nastinsuranceparagoninbox@amazon.com' },
        xferAssets: { search: 'relay-asset-verification-appeals@amazon.com', option: 'relay-asset-verification-appeals@amazon.com' },
        xferSiteEscalations: { search: 'relay-site-escalations@amazon.com', option: 'relay-site-escalations@amazon.com' },
        xferDriverAssignment: { search: 'relay-driver-assignment-support@amazon.com', option: 'relay-driver-assignment-support@amazon.com' },
        xferSafetyRewards: { search: 'relay-safety-rewards-queue@amazon.com', option: 'relay-safety-rewards-queue@amazon.com' },
        xferSuspensionAppeals: { search: 'relay-am@amazon.com', option: 'relay-am@amazon.com' },
        xferAccountVerification: { search: 'relay-account-verification@amazon.com', option: 'relay-account-verification@amazon.com' }
    };
var pendingTransfer = null;
var transferWatchTimer = null;
var transferSendClicked = false;
var transferSawReply = false;

function xferFindKatButton(label) {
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

function xferFindRadio(name) {
    var labels = document.querySelectorAll('label');
    for (var i = 0; i < labels.length; i++) {
        if (labels[i].textContent.trim() === name) {
            var input = labels[i].querySelector('input[type="radio"]');
            if (input) { return input; }
            var forId = labels[i].getAttribute('for');
            if (forId) {
                var target = document.getElementById(forId);
                if (target) { return target; }
            }
        }
    }
    var katLabels = document.querySelectorAll('kat-label');
    for (var k = 0; k < katLabels.length; k++) {
        if ((katLabels[k].getAttribute('text') || '').trim() === name) {
            var kFor = katLabels[k].getAttribute('for');
            if (kFor) {
                var kTarget = document.getElementById(kFor);
                if (kTarget) { return kTarget; }
            }
        }
    }
    var radios = document.querySelectorAll('[role="radio"], input[type="radio"], kat-radio');
    for (var j = 0; j < radios.length; j++) {
        var r = radios[j];
        var txt = (r.getAttribute('label') || r.getAttribute('aria-label') || r.textContent || '').trim();
        if (txt === name) { return r; }
    }
    return null;
}

function xferClickRadio(name) {
    var r = xferFindRadio(name);
    if (!r) { return false; }
    var id = r.id || (r.getAttribute && r.getAttribute('id')) || '';
    if (id) {
        var lab = document.querySelector('label[for="' + id + '"]');
        if (lab) { lab.click(); }
    }
    r.click();
    return true;
}

function xferFindSearchBox() {
    var box = document.querySelector('input[placeholder="Type here to search"]');
    if (box) { return box; }
    box = document.querySelector('textarea[placeholder="Type here to search"]');
    if (box) { return box; }
    var inputs = document.querySelectorAll('input, textarea');
    for (var i = 0; i < inputs.length; i++) {
        if ((inputs[i].getAttribute('placeholder') || '') === 'Type here to search') { return inputs[i]; }
    }
    return null;
}

function xferSetSearch(text) {
    var box = xferFindSearchBox();
    if (!box) { return false; }
    try {
        var proto = box.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
        var setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
        setter.call(box, text);
    } catch (e) {
        box.value = text;
    }
    box.dispatchEvent(new Event('input', { bubbles: true }));
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
}

function xferFindOption(text) {
    var opts = document.querySelectorAll('[role="option"]');
    for (var i = 0; i < opts.length; i++) {
        if (opts[i].textContent.trim() === text) { return opts[i]; }
    }
    var alts = document.querySelectorAll('kat-option, li');
    for (var j = 0; j < alts.length; j++) {
        if (alts[j].textContent.trim() === text) { return alts[j]; }
    }
    var natives = document.querySelectorAll('option');
    for (var k = 0; k < natives.length; k++) {
        var nv = natives[k].value || natives[k].getAttribute('value') || '';
        if (nv === text || natives[k].textContent.trim() === text) { return natives[k]; }
    }
    return null;
}

function xferClickOption(el) {
    if (!el) { return false; }
    el.click();
    if (el.tagName === 'OPTION') {
        el.selected = true;
        var sel = el.parentElement;
        while (sel && sel.tagName !== 'SELECT') { sel = sel.parentElement; }
        if (sel) {
            try {
                var setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
                setter.call(sel, el.value);
            } catch (e) {
                sel.value = el.value;
            }
            sel.dispatchEvent(new Event('change', { bubbles: true }));
            sel.dispatchEvent(new Event('input', { bubbles: true }));
        }
    }
    return true;
}

function xferListOptionTexts() {
    var out = [];
    var opts = document.querySelectorAll('[role="option"]');
    for (var i = 0; i < opts.length && out.length < 10; i++) {
        out.push(opts[i].textContent.trim());
    }
    var natives = document.querySelectorAll('option');
    for (var j = 0; j < natives.length && out.length < 10; j++) {
        out.push(natives[j].value || natives[j].textContent.trim());
    }
    return out.join(' | ');
}

function xferReadQueue() {
    var els = document.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
        if (els[i].textContent.trim() === 'Queue:') {
            var row = els[i].parentElement;
            if (row) {
                var txt = row.textContent.replace('Queue:', '').trim();
                if (txt) { return txt; }
            }
        }
    }
    return null;
}

function xferFindSendButton() {
    return xferFindKatButton('Send');
}

function xferPreviewHeading() {
    var heads = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    for (var i = 0; i < heads.length; i++) {
        if (heads[i].textContent.trim() === 'REVIEW YOUR REPLY') { return heads[i]; }
    }
    return null;
}

function xferSendSuccessSeen() {
    var els = document.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
        var t = els[i].textContent || '';
        if (t.indexOf('Email was sent successfully') !== -1) { return true; }
    }
    return false;
}

function xferReplyOpen() {
    return !!xferFindKatButton('Review') || !!xferPreviewHeading();
}

function xferWaitFor(check, timeoutMs, pollMs) {
    return new Promise(function(resolve) {
        var start = Date.now();
        function tick() {
            var val = null;
            try { val = check(); } catch (e) { val = null; }
            if (val) { resolve(val); return; }
            if (Date.now() - start >= timeoutMs) { resolve(null); return; }
            setTimeout(tick, pollMs);
        }
        tick();
    });
}

// Transferred cases stay Work-in-Progress, not Resolved - the receiving
// queue still has work to do. Finds the status radio by its label text,
// the same way the transfer panel finds the 'Another queue' radio: the
// label reads "Work-in-Progress" (hyphens), so a value lookup never
// matched. Sets the status dropdown group to match. Retries up to
// 10 times.
function setCaseStatus(statusValue, attempts) {
    if (attempts <= 0) {
        console.warn('[Transfers] Could not find ' + statusValue + ' status radio after retries');
        return;
    }
    if (xferFindRadio(statusValue)) {
        xferClickRadio(statusValue);
        var caseStatusGroup = document.querySelector('#case-status-dropdown-button-group');
        if (caseStatusGroup) {
            caseStatusGroup.value = statusValue;
            caseStatusGroup.dispatchEvent(new Event('change', { bubbles: true }));
        }
        console.log('[Transfers] Status set to ' + statusValue);
    } else {
        console.log('[Transfers] ' + statusValue + ' status radio not found, retrying... (' + attempts + ' left)');
        setTimeout(function() {
            setCaseStatus(statusValue, attempts - 1);
        }, 1000);
    }
}

function armTransfer(id) {
    var dest = TRANSFER_DESTINATIONS[id];
    if (!dest) {
        console.warn('[Transfers] No destination for button ' + id);
        return;
    }
    pendingTransfer = { id: id, search: dest.search, option: dest.option };
    transferSendClicked = false;
    transferSawReply = false;
    console.log('[Transfers] Armed - transfer to ' + dest.option + ' will run after Send');
    setCaseStatus('Work-in-Progress', 10);
    xferStartWatch();
}

function disarmTransfer(reason) {
    if (!pendingTransfer) { return; }
    console.log('[Transfers] Disarmed (' + reason + ')');
    pendingTransfer = null;
    transferSendClicked = false;
    transferSawReply = false;
    xferStopWatch();
    if (reason === 'another button clicked' || reason === 'reply closed without sending') {
        setCaseStatus('Resolved', 10);
    }
}

function xferStartWatch() {
    if (transferWatchTimer) { return; }
    transferWatchTimer = setInterval(xferWatchTick, TRANSFER_CFG.pollMs);
}

function xferStopWatch() {
    if (transferWatchTimer) { clearInterval(transferWatchTimer); transferWatchTimer = null; }
}

function xferWatchTick() {
    if (!pendingTransfer) { xferStopWatch(); return; }
    if (xferReplyOpen()) { transferSawReply = true; }
    var sendBtn = transferSendClicked ? null : xferFindSendButton();
    if (sendBtn && !sendBtn.__xferTracked) {
        sendBtn.__xferTracked = true;
        sendBtn.addEventListener('click', function() {
            if (!pendingTransfer) { return; }
            console.log('[Transfers] Send clicked - waiting for the reply to go out');
            transferSendClicked = true;
            xferWaitForSendDone(pendingTransfer);
        });
        console.log('[Transfers] Send button found - transfer to ' + pendingTransfer.option + ' will run after Send');
    }
    if (!transferSendClicked && transferSawReply && !xferReplyOpen()) {
        disarmTransfer('reply closed without sending');
    }
}

function xferWaitForSendDone(dest) {
    xferWaitFor(function() {
        return xferPreviewHeading() ? null : true;
    }, TRANSFER_CFG.sendWaitMs, TRANSFER_CFG.pollMs).then(function(done) {
        if (!done) {
            console.warn('[Transfers] ABORT: review preview did not close within ' + (TRANSFER_CFG.sendWaitMs / 1000) + 's - transfer NOT run. If the reply went out, transfer manually.');
            disarmTransfer('send not confirmed');
            return;
        }
        console.log('[Transfers] Reply sent - running transfer to ' + dest.option + (xferSendSuccessSeen() ? ' (success banner seen)' : ' (no success banner seen)'));
        disarmTransfer('transfer running');
        xferRunTransfer(dest).then(function(ok) {
            if (ok) {
                console.log('[Transfers] Transfer complete - case is now in ' + dest.option);
                setCaseStatus('Work-in-Progress', 10);
            } else {
                console.warn('[Transfers] Transfer did NOT complete - check the Queue value and transfer manually if needed');
            }
        });
    });
}

async function xferRunTransfer(dest) {
    console.log('[Transfers] Opening the Transfer panel');
    var transferBtn = xferFindKatButton('Transfer');
    if (!transferBtn) {
        console.warn('[Transfers] ABORT: Transfer button not found');
        return false;
    }
    transferBtn.click();
    var radio = await xferWaitFor(function() { return xferFindRadio('Another queue'); }, TRANSFER_CFG.stepWaitMs, TRANSFER_CFG.pollMs);
    if (!radio) {
        console.warn('[Transfers] ABORT: transfer panel did not open (no Another queue radio)');
        return false;
    }
    xferClickRadio('Another queue');
    console.log('[Transfers] Another queue selected - waiting for the search box');
    var searchBox = await xferWaitFor(function() { return xferFindSearchBox(); }, TRANSFER_CFG.stepWaitMs, TRANSFER_CFG.pollMs);
    if (!searchBox) {
        console.warn('[Transfers] ABORT: destination search box did not appear after selecting Another queue');
        return false;
    }
    if (!xferSetSearch(dest.search)) {
        console.warn('[Transfers] ABORT: destination search box not found');
        return false;
    }
    console.log('[Transfers] Searching for ' + dest.search);
    var option = await xferWaitFor(function() { return xferFindOption(dest.option); }, TRANSFER_CFG.stepWaitMs, TRANSFER_CFG.pollMs);
    if (!option) {
        console.warn('[Transfers] ABORT: no destination option matching "' + dest.option + '" (options now: ' + xferListOptionTexts() + ')');
        return false;
    }
    xferClickOption(option);
    console.log('[Transfers] Destination selected: ' + dest.option);
    var caseBtn = await xferWaitFor(function() {
        var b = xferFindKatButton('Transfer Case');
        if (!b) { return null; }
        if (b.disabled || b.hasAttribute('disabled')) { return null; }
        return b;
    }, TRANSFER_CFG.stepWaitMs, TRANSFER_CFG.pollMs);
    if (!caseBtn) {
        console.warn('[Transfers] ABORT: Transfer Case button never became enabled');
        return false;
    }
    caseBtn.click();
    console.log('[Transfers] Transfer Case clicked - waiting for the Queue to change');
    var queue = await xferWaitFor(function() {
        var q = xferReadQueue();
        if (!q) { return null; }
        return (q.indexOf(dest.option) !== -1 || q.indexOf(dest.search) !== -1) ? q : null;
    }, TRANSFER_CFG.queueWaitMs, TRANSFER_CFG.pollMs);
    if (!queue) {
        console.warn('[Transfers] Transfer Case was clicked but the Queue did not show ' + dest.option + ' within ' + (TRANSFER_CFG.queueWaitMs / 1000) + 's (Queue now: ' + xferReadQueue() + '). The transfer may still have gone through if the page reloaded - check the Queue value.');
        return false;
    }
    console.log('[Transfers] Queue is now: ' + queue);
    return true;
}
// ==== /TRANSFER-ON-SEND ====

    // Create button element with styles
    const createButton = ({ id, text, backgroundColor, hoverColor }) => {
        const button = document.createElement('button');
        const style = config.buttonStyle;
        const buttonBg = backgroundColor || style.backgroundColor;
        const buttonHover = hoverColor || style.hoverColor;
        button.dataset.bg = buttonBg;
        button.dataset.hover = buttonHover;

        Object.assign(button.style, {
            padding: style.padding,
            backgroundColor: buttonBg,
            color: style.textColor,
            border: 'none',
            borderRadius: style.borderRadius,
            cursor: 'pointer',
            margin: style.margin,
            fontSize: style.fontSize
        });

        button.textContent = text;
        button.addEventListener('mouseover', () => {
            if (!button.classList.contains('rfa-active')) {
                button.style.backgroundColor = buttonHover;
            }
        });
        button.addEventListener('mouseout', () => {
            if (!button.classList.contains('rfa-active')) {
                button.style.backgroundColor = buttonBg;
            }
        });
        button.addEventListener('click', () => {
            // Remove active state from all buttons
            document.querySelectorAll('.rfa-btn').forEach(btn => {
                btn.classList.remove('rfa-active');
                btn.style.outline = 'none';
                btn.style.backgroundColor = btn.dataset.bg || style.backgroundColor;
                btn.style.boxShadow = 'none';
            });
            // Set active state on clicked button
            button.classList.add('rfa-active');
            button.style.outline = '3px solid #ffffff';
            button.style.boxShadow = '0 0 0 5px ' + buttonHover;
            button.style.backgroundColor = buttonHover;
            insertResponse(responses[id]);
            // Transfer-on-Send: arm a transfer for TRANSFERS buttons, drop any armed transfer for other buttons.
            if (id.indexOf('xfer') === 0) {
                armTransfer(id);
            } else {
                disarmTransfer('another button clicked');
                // The button itself marks the case Resolved - no automatic
                // resolve after the reply locks.
                setCaseStatus('Resolved', 10);
            }
        });

        button.classList.add('rfa-btn');
        return button;
    };

    function AfterLock() {
        console.log("AfterLock");
        var lockButton = document.querySelector('[label="Lock Case"]');
        var releaseButton = document.querySelector('[label="Release Case"]');

        if (!releaseButton) {
            lockButton.click();
            console.log("Failed");
            setTimeout(function(){
                AfterLock();
            }, 1000);
        } else {
            console.log("Passed");

            // Change signature
            setTimeout(function(){
                console.log("Edit Signature 1");
                EditSignature();
            }, 2000);

            // No automatic resolve here - the reply buttons set the case
            // status themselves when clicked (Resolved for a normal reply,
            // Work-in-Progress for a transfer or WIP/SIM).

            // Open reply
            setTimeout(function(){
                console.log("REPLY");
                try {
                    const replyButton = document.querySelector('[label="Reply"]') ||
                          document.querySelector('.parent_WyMkx sm_XoUib end_ccRLn') ||
                          Array.from(document.getElementsByTagName('button')).find(b => b.textContent.includes('Reply'));

                    if (replyButton) {
                        replyButton.click();
                        console.log("Reply button clicked successfully");
                    } else {
                        console.log("Reply button not found");
                    }
                } catch (error) {
                    console.error("Error clicking reply button:", error);
                }
            }, 500);

            // Remove CC'd emails
            setTimeout(function(){
                console.log("CCEMAIL");
                var removeCC = document.querySelectorAll('[aria-label="Remove tag"]');
                if (removeCC.length > 1) {
                    for (var x = removeCC.length - 1; x > 0; x--) {
                        removeCC[x].click();
                    }
                }
            }, 2200);
        }
    }

    // ---- 3-way switch: switch to this script's responses from any other bar ----
    let crossQueueMode = false;
    let hiddenBarId = '';
    let hiddenBarLabel = '';
    const OTHER_BARS = [
        { id: 'tm-main-bar', label: 'Support' },
        { id: 'tm-tech-bar', label: 'Tech' },
        { id: 'tm-rcm-bar', label: 'RCM' }
    ];
    function hideOtherBars() {
        OTHER_BARS.forEach(function(other) {
            const bar = document.getElementById(other.id);
            if (bar) { hiddenBarId = other.id; hiddenBarLabel = other.label; bar.dataset.tmHiddenByOverride = '1'; bar.style.display = 'none'; }
        });
    }
    function unhideOtherBars() {
        if (hiddenBarId) {
            const bar = document.getElementById(hiddenBarId);
            if (bar && bar.dataset.tmHiddenByOverride) { bar.style.display = 'flex'; delete bar.dataset.tmHiddenByOverride; }
        }
        hiddenBarId = ''; hiddenBarLabel = '';
    }
    function switchBackFromOverride() {
        const own = document.getElementById('tm-auctions-bar');
        if (own) { own.remove(); }
        crossQueueMode = false;
        unhideOtherBars();
    }
    function attachSwitchToNativeBars() {
        OTHER_BARS.forEach(function(other) {
            const nativeBar = document.getElementById(other.id);
            if (!nativeBar || nativeBar.querySelector('[id^="tm-back-to-"]')) { return; }
            let tray = nativeBar.querySelector('.tm-switch-tray');
            if (!tray) {
                tray = document.createElement('div');
                tray.className = 'tm-switch-tray';
                nativeBar.appendChild(tray);
            }
            // Re-assert in-flow layout on every tick: an older script
            // version may have created this tray with absolute
            // positioning, which floats it over the last row's buttons.
            Object.assign(tray.style, { position: '', bottom: '', right: '', zIndex: '', display: 'flex', gap: '6px', justifyContent: 'flex-end', width: '100%', boxSizing: 'border-box', marginTop: '10px' });
            if (tray.querySelector('#tm-switch-to-auctions')) { return; }
            const btn = document.createElement('button');
            btn.id = 'tm-switch-to-auctions';
            btn.textContent = 'Switch to Auctions responses';
            Object.assign(btn.style, { backgroundColor: '#ff6600', color: 'white', border: 'none', borderRadius: '4px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' });
            btn.addEventListener('click', () => { crossQueueMode = true; init(true); });
            tray.appendChild(btn);
        });
    }
    setInterval(attachSwitchToNativeBars, 1000);

    // Initialize
    const init = (isOverride) => {
        crossQueueMode = !!isOverride;
        if (document.getElementById('tm-auctions-bar')) { return; }
        console.log('RFA Auctions Script initialized');

        // Create response buttons container
        const container = document.createElement('div');
        container.id = 'tm-auctions-bar';
        Object.assign(container.style, config.containerStyle);
        if (crossQueueMode) {
            hideOtherBars();
            const backBtn = document.createElement('button');
            backBtn.id = hiddenBarId ? 'tm-back-to-' + hiddenBarLabel.toLowerCase() : 'tm-back-to-other';
            backBtn.textContent = hiddenBarLabel ? 'Back to ' + hiddenBarLabel + ' responses' : 'Back to responses';
            Object.assign(backBtn.style, { alignSelf: 'flex-end', order: '99', marginTop: '10px', backgroundColor: '#6b7280', color: 'white', border: 'none', borderRadius: '4px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' });
            backBtn.addEventListener('click', switchBackFromOverride);
            container.appendChild(backBtn);
        }

        // One labeled row per group, same layout as Support/Tech: label + wrapped buttons
        config.buttonGroups.forEach(group => {
            const groupRow = document.createElement('div');
            Object.assign(groupRow.style, { display: 'flex', alignItems: 'center', width: '100%', gap: '3px', flexWrap: 'wrap' });
            const label = document.createElement('div');
            Object.assign(label.style, { width: '145px', minWidth: '145px', fontSize: '11px', fontWeight: 'bold', color: group.labelColor, textAlign: 'right', paddingRight: '8px', flexShrink: '0' });
            label.textContent = group.name;
            groupRow.appendChild(label);
            const buttonsRow = document.createElement('div');
            Object.assign(buttonsRow.style, { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '3px', flex: '1' });
            group.buttons.forEach(buttonConfig => {
                buttonsRow.appendChild(createButton({
                    ...buttonConfig,
                    backgroundColor: group.backgroundColor,
                    hoverColor: group.hoverColor
                }));
            });
            groupRow.appendChild(buttonsRow);
            container.appendChild(groupRow);
        });

        document.body.insertBefore(container, document.body.firstChild);

        // Sidebar shift, same as Support/Tech: unpin and move down by bar height
        const shiftSidebar = () => {
            const bar = document.getElementById('tm-auctions-bar');
            const sidebar = document.getElementById('page-sidebar');
            if (!bar || !sidebar || bar.offsetHeight <= 0) { return false; }
            if (sidebar.dataset.tmOriginalTop === undefined) {
                const currentTop = parseInt(sidebar.style.top, 10);
                sidebar.dataset.tmOriginalTop = isNaN(currentTop) ? '71' : String(currentTop);
            }
            const originalTop = parseInt(sidebar.dataset.tmOriginalTop, 10);
            const newTop = (originalTop + bar.offsetHeight) + 'px';
            if (sidebar.style.top !== newTop) { sidebar.style.top = newTop; }
            if (sidebar.style.position !== 'absolute') { sidebar.style.position = 'absolute'; }
            const grid = document.querySelector('.dvr-grid_GL0L3, [class*="dvr-grid"]');
            if (grid && grid.style.marginTop) { grid.style.marginTop = ''; }
            return true;
        };
        shiftSidebar();
        if (!window.__tmAuctionsSidebarObserver) {
            window.__tmAuctionsSidebarObserver = new MutationObserver(function() { shiftSidebar(); });
            window.__tmAuctionsSidebarObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true });
        }
        if (!window.__tmAuctionsSidebarResize) {
            window.__tmAuctionsSidebarResize = true;
            window.addEventListener('resize', shiftSidebar);
        }

        // Only lock case for RFA queue
        setTimeout(function(){
            if (crossQueueMode) { return; }
            try {
                var myQueue = "relay-auctions-suppport@amazon.com";
                var p = document.getElementsByClassName("label");
                var currentQueue = p[2].nextElementSibling;
                if (currentQueue.textContent === myQueue) {
                    setTimeout(function(){
                        AfterLock();
                    }, 1000);
                }
                // else: gate already verified the queue, so do nothing
                // here — the old else-branch re-called init() and could
                // duplicate the bar on a non-matching queue.
            } catch(e) {
                console.log(e);
            }
        }, 1000);
    };

    let lastUrl = location.href;
    let urlCheckInterval;

    // Function to handle URL changes
    function handleUrlChange() {
        const currentUrl = location.href;
        if (currentUrl !== lastUrl) {
            lastUrl = currentUrl;
            clearTimeout(urlCheckInterval);
            urlCheckInterval = setTimeout(function() {
                const oldBar = document.getElementById('tm-auctions-bar');
                if (oldBar) { oldBar.remove(); }
                waitForQueueGate(init);
            }, 1500);
        }
    }

    // Setup URL change detection
    function setupUrlChangeDetection() {
        const originalPushState = history.pushState;
        const originalReplaceState = history.replaceState;

        history.pushState = function(...args) {
            originalPushState.apply(this, args);
            handleUrlChange();
        };

        history.replaceState = function(...args) {
            originalReplaceState.apply(this, args);
            handleUrlChange();
        };

        window.addEventListener('popstate', handleUrlChange, false);
        window.addEventListener('hashchange', handleUrlChange, false);

        const observer = new MutationObserver(() => {
            if (location.href !== lastUrl) {
                handleUrlChange();
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    // Queue gate: only activate when the case's Queue field is this
    // script's queue — same pattern as the Support/Tech scripts, so all
    // three can stay enabled at the same time without showing two bars.
    const allowedQueueValues = new Set([
        "relay-auctions-suppport@amazon.com" // auctions queue (spelling as on the case)
    ]);

    function readQueueValue() {
        const labels = document.querySelectorAll('.label');
        for (const el of labels) {
            if (el.textContent.trim().replace(':', '') === 'Queue') {
                const val = el.nextElementSibling;
                if (val) {
                    return val.textContent.trim();
                }
            }
        }
        return '';
    }

    function waitForQueueGate(onPass) {
        let attempts = 0;
        const check = () => {
            const queue = readQueueValue();
            if (allowedQueueValues.has(queue)) {
                onPass();
                return;
            }
            if (queue) {
                console.log('[Auctions script] Queue gate: queue is not relay-auctions-suppport@amazon.com, not activating.');
                return;
            }
            attempts++;
            if (attempts < 30) {
                setTimeout(check, 500);
            } else {
                console.log('[Auctions script] Queue gate: queue is not relay-auctions-suppport@amazon.com, not activating.');
            }
        };
        check();
    }

    // Initialize everything
    function initialize() {
        setupUrlChangeDetection();
        waitForQueueGate(init);
    }

    // Wait for DOM to be fully loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();
    }

})();
