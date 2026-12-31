// ==UserScript==
// @name         RCM Support Team
// @namespace    http://tampermonkey.net/
// @version      1.6
// @updateURL    https://raw.githubusercontent.com/powersjohnt-dotcom/relay-tampermonkey/main/RCM-Team.user.js
// @downloadURL  https://raw.githubusercontent.com/powersjohnt-dotcom/relay-tampermonkey/main/RCM-Team.user.js
// @description  Automatically inserts responses for Relay Short-Term Contract (RCM) issues
// @author       Julian Woolcott & Hayden Lindsey & Sheshu Venugopal
// @match        https://paragon-na.amazon.com/hz/view-case?caseId=*
// @grant        none
// ==/UserScript==
    /*UPDATES:
    12/31/2026: v1.6 updates the Driver Assignment response (adds the driver availability conflict warning section) and the Missing Blocks response (adds the unused capacity payment section).
    12/31/2026: v1.5 moves the [MISSING: ...] buttons into the Block Outside of Contract pop-up itself (custom dialog with Use value, [MISSING: field], and Cancel reply buttons) and removes the MISSING INFO group from the bar.
    12/31/2026: v1.4 adds a MISSING INFO group with [MISSING: Block ID], [MISSING: Contract ID] and [MISSING: Block Date] buttons that insert the marker at the cursor in the reply without changing status or dropdowns.
    12/31/2026: v1.3 adds a skip option to the Block Outside of Contract fill-in prompts; skipped fields insert as [MISSING: field] so the gap is obvious in the reply.
    12/30/2026: v1.2 fixes the @match line (a trailing comment kept the script from running on case pages).
    12/30/2026: v1.1 adds the Block Schedule response (Contracts / Adjustment, Resolved) and replaces the Access After Suspension response.
    12/30/2026: First release (v1.0): RCM queue script with 14 contract responses and 11 transfer buttons, queue-gated to rcm-support, with switch buttons to and from the Support, Tech and Auctions bars.
    */
    // Configuration object
const dropdownMappings = {
    "Overlapping (DACM)": { category: "Tender/Block Issue", categoryValue: "37058497981", code: "Overlapping Blocks", codeValue: "39475734511" },
    "Driver Assignment": { category: "Contract Feedback", categoryValue: "37058497961", code: "Duration/End", codeValue: "39475734421" },
    "More Information": { category: "Contract Feedback", categoryValue: "37058497961", code: "General", codeValue: "39475734461" },
    "Case Under Review": { category: "Contract Feedback", categoryValue: "37058497961", code: "General", codeValue: "39475734461" },
    "Payments": { category: "Payment Related", categoryValue: "37058498001", code: "Dispute- General", codeValue: "39474112971" }, // Payments code value unverified: not in the pasted dropdown HTML, carried from R4C Payment Dispute
    "Missing Blocks": { category: "Tender/Block Issue", categoryValue: "37058497981", code: "Missing Blocks", codeValue: "39475734501" },
    "Access After Suspension": { category: "RCM Access", categoryValue: "37058497971", code: "Training", codeValue: "39475734491" },
    "Access to Contracts": { category: "RCM Access", categoryValue: "37058497971", code: "Access Requests", codeValue: "39475734471" },
    "Rates": { category: "Contract Feedback", categoryValue: "37058497961", code: "Rates", codeValue: "39475734441" },
    "Block Outside of Contract": { category: "Contract Feedback", categoryValue: "37058497961", code: "Duration/End", codeValue: "39475734421" },
    "Tech Issues": { category: "Contract Feedback", categoryValue: "37058497961", code: "General", codeValue: "39475734461" },
    "Performance": { category: "Performance", categoryValue: "37058498011", code: "Dispute", codeValue: "39475734611" },
    "Out of Scope": { category: "Contract Feedback", categoryValue: "37058497961", code: "General", codeValue: "39475734461" },
    "Contract Visibility": { category: "Contract Feedback", categoryValue: "37058497961", code: "General", codeValue: "39475734461" },
    "Block Schedule": { category: "Contracts", categoryValue: "37058497941", code: "Adjustment", codeValue: "" }, // Adjustment code value unverified: not in the pasted dropdown HTML, matched by label
    "Transfer to Trip Completion Dispute":        { category: "In-Transit Issues", categoryValue: "37058497991", code: "On-Site Issues (ROC)", codeValue: "39474113041" },
    "Transfer to Driver Verification":  { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Carrier Account", codeValue: "48827582001" },
    "Transfer to App & Web Portal":     { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Relay Mobile App", codeValue: "48827582041" },
    "Transfer to Insurance":            { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Carrier Account", codeValue: "48827582001" },
    "Transfer to Assets":               { category: "In-Transit Issues", categoryValue: "37058497991", code: "On-Site Issues (ROC)", codeValue: "39474113041" },
    "Transfer to Site Escalations":     { category: "In-Transit Issues", categoryValue: "37058497991", code: "On-Site Issues (ROC)", codeValue: "39474113041" },
    "Transfer to Driver Assignment":    { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Carrier Account", codeValue: "48827582001" },
    "Transfer to Auctions":             { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Carrier Account", codeValue: "48827582001" },
    "Transfer to Safety Rewards":       { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Carrier Account", codeValue: "48827582001" },
    "Transfer to Suspension Appeals":   { category: "RLB Access", categoryValue: "39778217681", code: "Suspended", codeValue: "39474112901" },
    "Transfer to Account Verification": { category: "RLB Tech Issue", categoryValue: "37056877931", code: "Carrier Account", codeValue: "48827582001" },

};
function setDropdownValue(dropdownId, value, displayName) {
    const dropdown = document.querySelector('#' + dropdownId);
    if (!dropdown) {
        console.warn('Dropdown #' + dropdownId + ' not found');
        return false;
    }

    // Open the dropdown first
    var trigger = dropdown.querySelector('.dropdown-trigger') ||
                  dropdown.querySelector('.header-row') ||
                  dropdown.shadowRoot?.querySelector('.dropdown-trigger');
    if (trigger) {
        trigger.click();
    }

    // Wait for dropdown to open, then click the correct option
    setTimeout(function() {
        // Find and click the matching option
        var options = dropdown.querySelectorAll('kat-option, .option-row, li');
        var found = false;
        options.forEach(function(opt) {
            if (opt.getAttribute('value') === value || opt.textContent.trim() === displayName) {
                opt.click();
                found = true;
                console.log('Clicked option: ' + displayName + ' (' + value + ')');
            }
        });

        // Fallback: if no option was found by click, set it directly
        if (!found) {
            dropdown.value = value;
            console.log('Fallback set ' + dropdownId + ' to: ' + displayName + ' (' + value + ')');
        }
    }, 300);

    return true;
}

function autoSelectDropdowns(buttonLabel) {
    const mapping = dropdownMappings[buttonLabel];
    if (!mapping) {
        console.warn('No dropdown mapping found for button: ' + buttonLabel);
        return;
    }

    // Step 1: Set the Reason Category dropdown
    setDropdownValue('resolutionCategoryFormDropdown', mapping.categoryValue, mapping.category);

    // Step 2: Wait for the Reason Code dropdown to update its options, then set it
    setTimeout(function() {
        setDropdownValue('resolutionReasonFormDropdown', mapping.codeValue, mapping.code);
    }, 800);
}


(function() {
    'use strict';
    const config = {
buttonGroups: [
    {
        name: 'TRANSFERS',
        backgroundColor: '#0f766e',
        hoverColor: '#115e59',
        labelColor: '#0f766e',
        buttons: [
            { id: 'xferTripDisputes', text: 'Transfer to Trip Completion Dispute' },
            { id: 'xferDriverVerification', text: 'Transfer to Driver Verification' },
            { id: 'xferAppPortal', text: 'Transfer to App & Web Portal' },
            { id: 'xferInsurance', text: 'Transfer to Insurance' },
            { id: 'xferAssets', text: 'Transfer to Assets' },
            { id: 'xferSiteEscalations', text: 'Transfer to Site Escalations' },
            { id: 'xferDriverAssignment', text: 'Transfer to Driver Assignment' },
            { id: 'xferAuctions', text: 'Transfer to Auctions' },
            { id: 'xferSafetyRewards', text: 'Transfer to Safety Rewards' },
            { id: 'xferSuspensionAppeals', text: 'Transfer to Suspension Appeals' },
            { id: 'xferAccountVerification', text: 'Transfer to Account Verification' }
        ]
    },
    {
        name: "CONTRACTS & BLOCKS",
        backgroundColor: '#0b66c3',
        hoverColor: '#084a8c',
        labelColor: '#0b66c3',
        buttons: [
            { id: 'overlappingDacm', text: "Overlapping (DACM)" },
            { id: 'driverAssignment', text: "Driver Assignment" },
            { id: 'missingBlocks', text: "Missing Blocks" },
            { id: 'blockOutsideContract', text: "Block Outside of Contract" },
            { id: 'contractVisibility', text: "Contract Visibility" },
            { id: 'rates', text: "Rates" },
            { id: 'blockSchedule', text: "Block Schedule" }
        ]
    },
    {
        name: "ACCESS, PAYMENTS & PERFORMANCE",
        backgroundColor: '#2e8b57',
        hoverColor: '#22663f',
        labelColor: '#2e8b57',
        buttons: [
            { id: 'accessToContracts', text: "Access to Contracts" },
            { id: 'accessAfterSuspension', text: "Access After Suspension" },
            { id: 'payments', text: "Payments" },
            { id: 'performance', text: "Performance" }
        ]
    },
    {
        name: "GENERAL",
        backgroundColor: '#6b7280',
        hoverColor: '#4b5563',
        labelColor: '#6b7280',
        buttons: [
            { id: 'moreInformation', text: "More Information" },
            { id: 'caseUnderReview', text: "Case Under Review" },
            { id: 'techIssues', text: "Tech Issues" },
            { id: 'outOfScope', text: "Out of Scope" }
        ]
    }
],
buttonStyle: {
    backgroundColor: '#0066c0',
    hoverColor: '#004b8c',
    textColor: 'white',
    padding: '5px 10px',
    borderRadius: '4px',
    margin: '0',
    fontSize: '12px'
},

containerStyle: {
    // Sticky, in the page flow: full width, Paragon's content shifts down
    // below the bar instead of sitting behind it, and the bar stays pinned
    // at the top while scrolling.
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
        overlappingDacm: `Dear Valued Carrier,

Thank you for reaching out regarding your Short-Term Contract scheduling concern.
Driver Availability Conflict Management gives your company more flexibility when a driver can't cover every block in a contract week.

How It Works

When Relay detects a scheduling conflict on a 37-hour solo contract, your company can choose Reduce Capacity. Instead of rejecting the whole contract, your company can drop only the blocks it can't cover. It's one click on the Contracts page, with no performance score impact.
To turn on conflict detection, assign drivers to your contract on the Contracts page by the Wednesday before the contract week.

Your Three Options (Deadline: Wednesday at 10:00 PM)

• Confirm Full Commitment — Keep all blocks. Full payment. No score impact.
• Reduce Capacity — Drop only the blocks that can't be covered. Payment for executed blocks. No score impact. One click, and it can't be undone.
• Reject the Contract — Exit entirely. No payment. Score impact: 1x (3+ weeks out) or 2x (within 3 weeks). Rejecting within the 24-hour grace period after booking has no impact.

After the Wednesday Deadline

If no action is taken, all blocks are scheduled as originally booked. Your company can still reject from the Trips page after blocks are tendered on Friday, but the score impact is higher: 1x (24+ hours before block start) or 4x (within 24 hours of execution).

Conflict Notifications

Relay sends in-portal messages on Mondays and Thursdays that list contracts with driver availability conflicts. Alerts also show on your Contracts page.`,
        driverAssignment: `Dear Valued Carrier,

Thank you for reaching out about the dates on your contract's driver assignment page and the driver availability conflict warning.

About the conflict warning

If your company has received a notification or sees the "potential driver availability conflict" warning on the driver assignment page, please note that it is a warning only. It doesn't remove your company's driver from the contract or prevent the assignment, so your company's driver can still be assigned.

About your contract dates

Your contract dates have not changed.

Why the driver assignment page shows different weeks

Driver assignment in Relay works one week in advance. Each week on the driver assignment page is the week when a driver is assigned for the following execution week. Because of this:
• The first assignment week is the week before your contract's first execution week.
• The last assignment week is the week before your contract's final execution week.
• The number of assignment weeks matches the number of execution weeks in your contract.
No trips will be scheduled during the assignment week before your contract starts.

Assignment deadline

To help avoid hours-of-service conflicts, we recommend assigning a driver to your contract one week before the first execution week, and then for every week after that, by Wednesday at 10:00 PM.`,
        moreInformation: `Dear Valued Carrier,

Thank you for reaching out regarding your short-term contract.
To look into this, could you please provide the Contract or Block ID? It begins with "C-" followed by numbers (for example, C-123456789) and appears in your booking confirmation email and on the Contracts tab. If you already provided one and we could not locate it, please double-check it for typos.
Screenshots of the contract on your Contracts page and the loads on your Trips page would also help.`,
        caseUnderReview: `Dear Valued Carrier,

Thank you for reaching out. We have received your case, and it is currently under review. A member of our team will follow up with you.
If the matter has already been resolved, no further action is needed. Otherwise, please reply with any additional details or documentation.`,
        payments: `Dear Valued Carrier,

Thank you for reaching out regarding your payment concern. Our Payments team reviews payment disputes, invoice adjustments, rate differences, and trip closeouts, and the steps below will get your request to them.
Our team can help with Short-Term Contract questions, including booking, contract access, block schedules, and block assignment.

How to submit a payment dispute

• Missing loads: go to Payments > Invoice > "+ Missing item," enter the Load IDs, and submit.
• Other invoice issues: go to Payments > Invoice, click the "…" under Action, and select Dispute Invoice.
• Or open a case in the Relay Support Center under the Payment topic.
Please include your Contract ID, affected VRIDs or Load IDs, dates, and any screenshots. Disputes should be filed within 30 calendar days of the invoice date.`,
        missingBlocks: `Dear Valued Carrier,

Thank you for reaching out regarding your contract schedule.

When blocks are released

Block schedules for booked contracts are released on the Friday before the execution week, which starts Sunday. If blocks haven't appeared yet, please check back later on Friday. If blocks still haven't appeared later that day, please reply with your SCAC and Contract ID.

Contract dates

A contract's start and end dates set the window when blocks may be tendered. Blocks can be scheduled on any day in that window, including the first and last days, and the first block may not fall on the start date. Contract and block times may display in a time zone other than your local one, so we recommend checking the time zone in your contract and block details.

Shift times

We are unable to confirm specific start times (day, evening, or night) at booking. Start times are based on network needs and can vary week to week. Once released, the Trips page shows each block's start day and time, origin, destination, and route.

Tour details

Tour details become available 12 hours before the block starts. In some cases they may change or be assigned after the block start, with a minimum 2-hour lead time.

Missing blocks and unused capacity payment

Our Payments team reviews payment disputes, invoice adjustments, rate differences, and trip closeouts. Your company can review its invoices under Payments > Invoice in Relay. If the unused capacity payment does not appear, please open a case in the Relay Support Center under the Payment topic with your SCAC, Contract ID, Block IDs received, and a description of the missing block. Please allow 24 to 48 hours for review.

Recommendations

• We recommend checking the Trips page each Friday and assigning a driver to each block.
• We recommend keeping the Relay Driver App open with location services on during trips.
• If your company can't cover a block, rejecting as early as possible keeps the score impact lower.
Per the Relay Carrier Terms of Service, Section 1, plans are subject to change. Amazon-initiated contract changes will not affect performance, and your company will receive written notice before a contract is terminated or modified.`,
        accessAfterSuspension: `Dear Valued Carrier,

Thank you for contacting us about access to Short-Term Contracts. We understand these opportunities are important to your company’s operations.

What’s happening: Your company’s access to book Short-Term Contracts was updated after a separate communication our team sent to your company. That message explains the reason for the change and any documentation requested.

When a carrier account is restricted or suspended, access to Short-Term Contracts is removed. Unfortunately, we aren’t able to grant or reinstate access to contracts. Once your company is eligible again, access will become available automatically.

What your company can do:

• Review the earlier message for details about the change.
• Keep booking through the Relay Load Board, which is still available to your company.
• For questions about that communication, reply directly to the original message so the team that sent it can review your request.
• For other Short-Term Contract questions, such as booking, block schedules or block assignment, please reply to this email and our team will be happy to help.`,
        blockSchedule: `Dear Valued Carrier,

Thank you for contacting us about your block schedule.

What we see: Your company’s contract has not changed. Its block dates are the same as when your company booked it. We aren’t able to move a block to make adjustments to blocks/contracts.

Your company’s options:

1. Run the blocks as scheduled. If your company has capacity, it can run each block on its scheduled date.
2. Use Driver Availability Conflict Management. If your company assigned a driver on the Contracts page by the Wednesday before the contract week, Relay flags blocks that conflict. Your company can then choose Reduce Capacity to drop only the blocks it can’t cover, with no performance score impact. The deadline to choose is Wednesday at 10:00 PM. Relay sends conflict alerts on Mondays and Thursdays, and they also show on your Contracts page.
3. Reject the block and file a Performance Dispute. If option 2 isn’t available, your company can reject the block in Relay. A rejection may affect your Performance Score. To file a dispute, go to the Performance page and click the Dispute button next to the Tour ID/VRID. If a load doesn’t show on your Performance tab under “last 6 active weeks” or “weekly,” it isn’t affecting your score. Please include:
• Contract ID, Block ID and this case number
• Screenshots of the Contracts page showing the contract dates
• Screenshots of the Trips page showing the conflicting blocks`,
        accessToContracts: `Dear Valued Carrier,

Thank you for reaching out regarding Short-Term Contract access.

Eligibility

Short-Term Contracts are available to carriers with a Performance Grade of B or above. Standby Contracts are available to carriers with a grade of A or A+. Your company's grade is based on four metrics: On-Time, Acceptance, App Usage, and Disruption-Free, and you can review it on your Scorecard in Relay. Access is determined systematically by your grade and account standing, and it updates automatically once your company meets the requirements.

Relay Contracts course

Completing the Relay Contracts course in the Relay Learning Center is part of Short-Term Contract eligibility. You can find the course here: https://relay.amazon.com/learning/all-resources?filterCriteria=&openCourse=db854106-075f-4578-a847-d313adbdc206
Once your company has completed the course and meets the Performance Grade requirement, access will appear automatically on your Contracts page.

How to book

• Log in to relay.amazon.com and open the Contracts tab.
• Browse Available Offers. You can filter by location, equipment type, driver type, contract duration, and more.
• Select an offer that fits your company's capacity and click Book. Contracts are available in Full-Week, Reservation, and Standby types.

Early Access

New offers are published each Wednesday with staggered access windows based on Performance Grade. A and A+ carriers get the first window, B+ carriers the second, and B carriers have general availability. We encourage you to log in promptly at the start of your window.`,
        rates: `Dear Valued Carrier,

Thank you for contacting us about your contract rate.
Contract rates and terms are set when a contract is booked, and they stay locked for the life of the contract.
If you have questions about rates, you can use Relay Assistant, the AI-powered tool in the Relay portal.
If this contract no longer meets your needs, your company may reject it from the Contracts page; please note that rejections may impact your Performance Score.
Payment dispute: After the blocks or tours are completed, you can submit a payment dispute if you have a concern about the payment:
• Go to Payments > Invoice, select the "..." under Action, and choose Dispute Invoice.
• Or open a case in the Relay Support Center under the Payment topic.
• Include your Contract ID, the affected Load IDs, the dates and any screenshots.
Disputes should be filed within 30 calendar days of the invoice date.`,
        blockOutsideContract: `Dear Valued Carrier,

Thank you for contacting us about Block [Block ID] on Contract [Contract ID], and for sending screenshots.
What we see: Contract [Contract ID] has not changed. Its dates are the same as when your company booked it.

Your company's options:

• Run the block if your company has capacity on [block date].
• Use Driver Availability Conflict Management. If your company assigned a driver on the Contracts page by the Wednesday before the contract week, Relay flags blocks that conflict. Your company can then choose Reduce Capacity to drop only the blocks it can't cover, with no performance score impact. The deadline to choose is Wednesday at 10:00 PM. Relay sends conflict alerts on Mondays and Thursdays, and they also show on your Contracts page.
• Reject the block and file a Performance Dispute. If option 2 isn't available, your company can reject the block in Relay. A rejection may affect your Performance Score. To file a dispute, go to the Performance page and click the Dispute button next to the Tour ID/VRID. If a load does not show on your Performance tab under "last 6 active weeks" or "weekly," it is not affecting your score. Please include:
• Contract ID, Block ID, and case number
• Screenshots of the Contracts page showing the contract dates
• Screenshots of the Trips page showing the block date
• Screenshots of any other contracts or blocks that conflict with this one
Payment concerns: Our Payments team reviews payment disputes and invoice adjustments. To submit one, go to Payments > Invoice, click the "..." under Action, and select Dispute Invoice. You can also open a case in the Relay Support Center under the Payment topic. Please file within 30 calendar days of the invoice date and include your Contract ID, Load IDs, dates, and screenshots.`,
        techIssues: `Dear Valued Carrier,

Thank you for reaching out regarding the technical issue your company is experiencing with the Relay app or web portal.
We recommend the following steps to resolve most app issues:
• Swipe to close the app completely, then reopen it.
• Restart the device.
• Make sure the Relay app is updated to the latest version.
• Make sure the device is running a supported operating system:
• Android: Android 7 or higher
• iPhone: iOS 9 or higher
If possible, please share the issue through the "Give Feedback" option in the app by selecting "Relay App" and describing what happened. Screenshots of any error messages are helpful.
If the issue continues with the app or website, please open a case in the Relay Support Center under the topic "Relay App & Web Portal Tech Support."`,
        performance: `Dear Valued Carrier,

Thank you for reaching out regarding your Relay Performance Score.
For concerns impacting your Relay Performance Score, please submit a Performance Dispute by navigating to the Performance page and clicking the Dispute button next to the applicable Tour ID/VRID. If a load does not reflect on your Performance tab, for "last 6 active weeks" or "weekly" then it is not impacting your Relay Performance Score.
To support your dispute, please include:
• Contract ID, Block ID, and case number
• Screenshots of the Contracts page showing the contract dates
• Screenshots of the Trips page showing the block date
• Screenshots of any other contracts or blocks that conflict with this one
If your concern involves the contract itself, please reply with your Contract ID and we will look into it.`,
        outOfScope: `Dear Valued Carrier,

Thank you for contacting us. We understand this matter is important to your company's operations. We have escalated it to the appropriate team for further review.
We will follow up with you once we receive an update. In the meantime, if you have more questions or concerns, or any documentation that would help support this issue, please reply to this email.`,
        contractVisibility: `Dear Valued Carrier,

Thank you for reaching out regarding contract visibility. There are several common reasons contracts may not appear, or a contract you saw earlier is no longer available:
• Search filters: filters saved in Available Offers, such as lanes, dates, equipment type, or location, can hide offers. Clearing or adjusting your filters may show more.
• Booked by another carrier: offers are first-come, first-served and are removed once booked or the quantity limit is reached.
• Weekly cycle: offers are released each Wednesday. If the cycle has ended, new offers publish the following Wednesday.
• Network demand: availability is based on forecasted needs by location and driver type, so the number of contracts and weeks can change from week to week. Weeks further out may start with smaller quantities.
• Performance Grade: a grade below B limits contract visibility.
• Insurance: a lapsed, pending, or unverified (RMIS) policy may temporarily restrict access.
• BASIC scores: Relay monitors FMCSA BASIC categories, which may affect eligibility.
• Quantity limits: there are limits per domicile and driver type per week.
• Account or compliance holds: open action items may limit access.

Recommended next steps

• Clear or adjust your saved filters in Available Offers.
• Review your Scorecard to confirm your Performance Grade and metrics.
• Confirm your insurance is current and verified in the Insurance tab.
• Check the Relay Support Center for open cases or action items.
• If everything looks in order, reply with the Contract ID, lane, or offer type so we can look into it.
Because contracts are offered on a first-come, first-served basis, they are not held or reserved for specific carriers. Favoriting offers and using price alerts can help your company act quickly.`,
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
        xferAuctions: `Dear Valued Carrier,

We are transferring your case to the Auctions team so they can help you with this issue.

Next time, you can reach them directly:

1. Click on Support Center
2. Click Create a new case
3. Select topic: Relay Actions Support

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

    };
    // Create and insert response
    var replyClicked = false;
const insertResponse = (response) => {
    const textArea = document.querySelector('textarea');
    if (textArea) {
        textArea.value = response;
        textArea.dispatchEvent(new Event('input', { bubbles: true }));
        textArea.style.height = "1px";
        setTimeout(function(){
            textArea.style.height = textArea.scrollHeight + "px";
        },800);
    }
};
    //Edit signature
    //                Julian    Dany       Isaiah      Kaesy     Jeremy      Ricky         Kristy      "Rebecca"
    const loginID = ["sheshuv", "proskeal", "khatania", "chmnnin", "kiranmst", "kanellye", "chroscoe", "teewoma", "joswyatt", "legoodm", "isaispen", "wilsojel", "vkandu", "vaishgch", "tnadas", "jxpowers", "sulkeirh", "klakendr", "marybixl", "mercedtu", "booxford" ]
    const initials = ["-SV", "-AP", "-AK", "-CM", "-KM", "-NK", "-RR","-TEW","-TW", "-LG", "-Zay", "-JW", "VK", "VS", "TD", "JP", "KS", "LR", "MB", "MT", "BO" ]

    // Spec sign-off in the signature box, so it rides at the end of every reply. Both winter notices in every signature: the case data has no reliable US/Canada signal, so each carrier reads their own section. Plain-text box, so links sit in parentheses.
    const winterBlockUS = "Attention Carriers — With winter weather approaching, preparation for challenging driving conditions is essential. We have several resources on Relay Learning Center, including Winter Weather Driving (https://relay.amazon.com/learning/all-resources?filterCriteria=winter) course, mechanical maintenance courses found under the \"Maintenance Category\" (https://relay.amazon.com/learning/home) and The 90-Second Garage series (https://relay.amazon.com/learning/all-resources?filterCriteria=90-second), which has been expanded to include quick tips on vehicle inspections and basic mechanical fixes. Be sure to take advantage of available Deals and Discounts (https://relay.amazon.com/rewards/value-added-service) to maintain a healthy fleet and perform thorough pre-trip and post-trip vehicle inspections. Stay safe this season!";
    const winterBlockCA = "Attention Carriers — With winter weather approaching, preparation for challenging driving conditions is essential. We have several resources on Relay Learning Centre, including Winter Weather Driving (https://relay.amazon.ca/learning/all-resources?filterCriteria=winter) course, mechanical maintenance courses found under the \"Maintenance Category\" (https://relay.amazon.ca/learning/all-resources?filterCriteria=maintenance) and the 90-Second Garage (https://relay.amazon.ca/learning/all-resources?filterCriteria=garage) series, which has been expanded to include quick tips on vehicle inspections and basic mechanical fixes. Be sure to perform thorough pre-trip and post-trip vehicle inspections. Stay safe this season!";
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
                var agentInitials = initials[userName].replace(/^-/, '');
                return "Relay Support Center: relay.amazon.com/cases/sc/help\r\nRelay Learning Center: relay.amazon.com/cases/sc/learning\r\nThanks for continuing to haul with Relay\r\n-" + agentInitials + "\r\nRelay Short-Term Contract Support\r\n\r\nUS CARRIERS (winter message)\r\n" + winterBlockUS + "\r\n\r\nCANADIAN CARRIERS (winter message)\r\n" + winterBlockCA;
            }
            function signatureIsReady(box, desired) {
                return !!(box && desired && box.value.indexOf("Relay Support Center:") === 0 && box.value.includes("Thanks for continuing to haul with Relay") && box.value.includes(desired.split("\r\n")[3]) && box.value.includes("Relay Short-Term Contract Support") && box.value.includes("US CARRIERS (winter message)") && box.value.includes(winterBlockUS) && box.value.includes("CANADIAN CARRIERS (winter message)") && box.value.includes(winterBlockCA));
            }
            function finish(ready) {
                signaturePromise = null;
                if (ready) console.log("[Relay Script] Signature verified: initials and winter notices are loaded.");
                else console.warn("[Relay Script] Signature could not be verified after retries; Review was not auto-clicked so the Paragon default signature is not sent by mistake.");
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
                        catch (e) { console.log("[Relay Script] EditSignature: signature toggle click failed, retrying. Error: " + (e && e.message ? e.message : e)); }
                    }
                }
                if (attempts < 40) setTimeout(attempt, 500);
                else finish(false);
            }
            attempt();
        });
        return signaturePromise;
    }
    // Create button element with styles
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
        xferInsurance: { search: 'nastinsuranceparagoninbox@amazon.com', option: 'nastinsuranceparagoninbox@amazon.com' },
        xferAssets: { search: 'relay-asset-verification-appeals@amazon.com', option: 'relay-asset-verification-appeals@amazon.com' },
        xferSiteEscalations: { search: 'relay-site-escalations@amazon.com', option: 'relay-site-escalations@amazon.com' },
        xferDriverAssignment: { search: 'relay-driver-assignment-support@amazon.com', option: 'relay-driver-assignment-support@amazon.com' },
        xferAuctions: { search: 'relay-auctions-suppport@amazon.com', option: 'relay-auctions-suppport@amazon.com' },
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

// Finds the status radio by its label text, the same way the transfer
// panel finds the 'Another queue' radio: the label reads
// "Work-in-Progress" (hyphens), so a value lookup never matched.
// Accepts a list of label variants and uses the first one present
// (the exact 'Pending Carrier Action' label is unverified). Sets the
// status dropdown group to match. Retries up to 10 times.
function setCaseStatus(statusValue, attempts) {
    var labels = Array.isArray(statusValue) ? statusValue : [statusValue];
    if (attempts <= 0) {
        console.warn('[Status] Could not find ' + labels.join(' / ') + ' status radio after retries');
        return;
    }
    var found = null;
    for (var i = 0; i < labels.length; i++) {
        if (xferFindRadio(labels[i])) { found = labels[i]; break; }
    }
    if (found) {
        xferClickRadio(found);
        var caseStatusGroup = document.querySelector('#case-status-dropdown-button-group');
        if (caseStatusGroup) {
            caseStatusGroup.value = found;
            caseStatusGroup.dispatchEvent(new Event('change', { bubbles: true }));
        }
        console.log('[Status] Status set to ' + found);
    } else {
        console.log('[Status] ' + labels.join(' / ') + ' status radio not found, retrying... (' + attempts + ' left)');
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


    // Case status per button, from the RCM spec. Transfer buttons set
    // Work-in-Progress through armTransfer instead.
    const BUTTON_STATUS = {
            "Overlapping (DACM)": "Work-in-Progress",
            "Driver Assignment": "Work-in-Progress",
            "More Information": "Pending Carrier Action",
            "Case Under Review": "Work-in-Progress",
            "Payments": "Resolved",
            "Missing Blocks": "Resolved",
            "Access After Suspension": "Resolved",
            "Access to Contracts": "Resolved",
            "Rates": "Resolved",
            "Block Outside of Contract": "Work-in-Progress",
            "Tech Issues": "Resolved",
            "Performance": "Resolved",
            "Out of Scope": "Work-in-Progress",
            "Contract Visibility": "Resolved",
            "Block Schedule": "Resolved"
    };
    // Buttons that need a 7-day follow-up hold after sending.
    const FOLLOW_UP_BUTTONS = ["Overlapping (DACM)", "Driver Assignment", "Block Outside of Contract"];
    function showFollowUpReminder(buttonText) {
        var old = document.getElementById('tm-rcm-followup-reminder');
        if (old) { old.remove(); }
        var banner = document.createElement('div');
        banner.id = 'tm-rcm-followup-reminder';
        Object.assign(banner.style, { position: 'fixed', bottom: '16px', left: '50%', transform: 'translateX(-50%)', zIndex: '10000', backgroundColor: '#7c2d12', color: 'white', borderRadius: '6px', padding: '12px 16px', fontSize: '14px', fontWeight: 'bold', boxShadow: '0 4px 16px rgba(0,0,0,0.4)', display: 'flex', gap: '12px', alignItems: 'center', maxWidth: '90vw' });
        var msg = document.createElement('span');
        msg.textContent = 'Follow-up reminder (' + buttonText + '): hold this case as Work in Progress for 7 days, then resolve it if the carrier has not replied.';
        var dismiss = document.createElement('button');
        dismiss.textContent = 'Dismiss';
        Object.assign(dismiss.style, { backgroundColor: 'white', color: '#7c2d12', border: 'none', borderRadius: '4px', padding: '6px 12px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer', flexShrink: '0' });
        dismiss.addEventListener('click', function() { banner.remove(); });
        banner.appendChild(msg);
        banner.appendChild(dismiss);
        document.body.appendChild(banner);
    }
    // Block Outside of Contract fill-ins: custom pop-up per field with a
    // [MISSING: field] button, so skipping is one click and the gap stays
    // obvious in the inserted reply. Resolves null if the reply is cancelled.
    function askBlockField(fieldLabel, step, total) {
        return new Promise(function(resolve) {
            var old = document.getElementById('tm-rcm-fill-dialog');
            if (old) { old.remove(); }
            var overlay = document.createElement('div');
            overlay.id = 'tm-rcm-fill-dialog';
            Object.assign(overlay.style, { position: 'fixed', inset: '0', zIndex: '10001', backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center' });
            var box = document.createElement('div');
            Object.assign(box.style, { backgroundColor: 'white', color: '#111827', borderRadius: '8px', padding: '18px', width: '420px', maxWidth: '92vw', boxShadow: '0 8px 32px rgba(0,0,0,0.35)', fontFamily: 'inherit' });
            var title = document.createElement('div');
            title.textContent = 'Block Outside of Contract (' + step + ' of ' + total + ')';
            Object.assign(title.style, { fontWeight: 'bold', fontSize: '15px', marginBottom: '8px' });
            var label = document.createElement('div');
            label.textContent = 'Enter the ' + fieldLabel + ', or use the [MISSING: ' + fieldLabel + '] button if the information is not available.';
            Object.assign(label.style, { fontSize: '13px', marginBottom: '10px' });
            var input = document.createElement('input');
            input.type = 'text';
            Object.assign(input.style, { width: '100%', boxSizing: 'border-box', padding: '8px', fontSize: '14px', border: '1px solid #9ca3af', borderRadius: '4px', marginBottom: '12px' });
            var row = document.createElement('div');
            Object.assign(row.style, { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' });
            function makeBtn(text, bg, color) {
                var b = document.createElement('button');
                b.textContent = text;
                Object.assign(b.style, { backgroundColor: bg, color: color, border: 'none', borderRadius: '4px', padding: '8px 12px', fontSize: '13px', fontWeight: 'bold', cursor: 'pointer' });
                return b;
            }
            var useBtn = makeBtn('Use value', '#0b66c3', 'white');
            var missingBtn = makeBtn('[MISSING: ' + fieldLabel + ']', '#b91c1c', 'white');
            var cancelBtn = makeBtn('Cancel reply', '#e5e7eb', '#111827');
            function done(value) {
                document.removeEventListener('keydown', onKey, true);
                overlay.remove();
                resolve(value);
            }
            function onKey(e) {
                if (e.key === 'Enter') { e.preventDefault(); useBtn.click(); }
                else if (e.key === 'Escape') { e.preventDefault(); done(null); }
            }
            useBtn.addEventListener('click', function() {
                var trimmed = input.value.trim();
                done(trimmed === '' || trimmed.toUpperCase() === 'SKIP' ? '[MISSING: ' + fieldLabel + ']' : trimmed);
            });
            missingBtn.addEventListener('click', function() { done('[MISSING: ' + fieldLabel + ']'); });
            cancelBtn.addEventListener('click', function() { done(null); });
            document.addEventListener('keydown', onKey, true);
            row.appendChild(cancelBtn);
            row.appendChild(missingBtn);
            row.appendChild(useBtn);
            box.appendChild(title);
            box.appendChild(label);
            box.appendChild(input);
            box.appendChild(row);
            overlay.appendChild(box);
            document.body.appendChild(overlay);
            input.focus();
        });
    }
    async function fillBlockOutsideContract(text) {
        var fields = [['[Block ID]', 'Block ID'], ['[Contract ID]', 'Contract ID'], ['[block date]', 'Block Date']];
        for (var i = 0; i < fields.length; i++) {
            var value = await askBlockField(fields[i][1], i + 1, fields.length);
            if (value === null) { return null; }
            text = text.split(fields[i][0]).join(value);
        }
        return text;
    }
const createButton = ({ id, text, backgroundColor, hoverColor }) => {
    const button = document.createElement('button');
    button.className = 'tm-response-btn';
    const style = config.buttonStyle;

    const buttonBg = backgroundColor || style.backgroundColor;
    const buttonHover = hoverColor || style.hoverColor;

    Object.assign(button.style, {
        padding: style.padding,
        backgroundColor: buttonBg,
        color: style.textColor,
        border: 'none',
        borderRadius: style.borderRadius,
        cursor: 'pointer',
        margin: style.margin,
        fontSize: style.fontSize,
        minWidth: '105px',
        whiteSpace: 'nowrap'
    });

    button.textContent = text;
    button.addEventListener('mouseover', () => {
        button.style.backgroundColor = buttonHover;
    });
    button.addEventListener('mouseout', () => {
        button.style.backgroundColor = buttonBg;
    });

button.addEventListener('click', async () => {
    var responseText = responses[id];
    if (id === 'blockOutsideContract') {
        responseText = await fillBlockOutsideContract(responseText);
        if (responseText === null) {
            console.log('Block Outside of Contract: fill-in cancelled, nothing inserted.');
            return;
        }
    }
    insertResponse(responseText);
    // Transfer-on-Send: arm a transfer for TRANSFERS buttons, drop any
    // armed transfer for other buttons. This runs before the override
    // return so status and transfers work even in override mode.
    if (id.indexOf('xfer') === 0) {
        armTransfer(id);
    } else {
        disarmTransfer('another button clicked');
        // The button itself sets the case status from the spec - no
        // automatic resolve after the reply locks.
        var status = BUTTON_STATUS[text] || 'Resolved';
        if (status === 'Pending Carrier Action') {
            setCaseStatus(['Pending Carrier Action', 'Pending'], 10);
        } else {
            setCaseStatus(status, 10);
        }
    }
    if (FOLLOW_UP_BUTTONS.indexOf(text) !== -1) {
        showFollowUpReminder(text);
    }
    if (crossQueueMode) {
        console.log("Override mode - text only, dropdowns untouched: " + text);
        return;
    }
    autoSelectDropdowns(text);

    // Click the "Review" button after response + dropdowns are done
    Promise.all([EditSignature(), new Promise(function(resolve) { setTimeout(resolve, 2000); })]).then(function(results) { var signatureReady = results[0];
        if (!signatureReady) return;
        console.log("REVIEW BUTTON - triggered by: " + text);
        function clickReview(attempts) {
            if (attempts <= 0) {
                console.warn("Review button not found after all retries");
                return;
            }
            const reviewBtn =
                document.querySelector('kat-button[label="Review"] button') ||
                document.querySelector('kat-button[data-csm-name="reply-composer-review"] button') ||
                Array.from(document.querySelectorAll('kat-button button')).find(b => b.textContent.trim() === 'Review');

            if (reviewBtn) {
                reviewBtn.click();
                console.log("Review button clicked successfully");
            } else {
                console.log("Review button not found, retrying... (" + attempts + " left)");
                setTimeout(function() {
                    clickReview(attempts - 1);
                }, 1000);
            }
        }
        clickReview(5);
    });
});


    return button;
};

    function AfterLock()
    {
        console.log("AfterLock");
        var lockButton = document.querySelector('[label="Lock Case"]');
        var releaseButton = document.querySelector('[label="Release Case"]');
        //setTimeout(function(){
        if(!releaseButton)
        {
            lockButton.click()
            console.log("Failed");
            setTimeout(function(){
                AfterLock();
            },1000);
        }
        else
        {
            console.log("Passed");

            //Change signature
            setTimeout(function(){
                console.log("Edit Signature 1");
                EditSignature();
            }, 2000);

            // No automatic resolve here - the reply buttons set the case
            // status themselves when clicked (Resolved for a normal reply,
            // Work-in-Progress for a transfer or WIP/SIM).


            //Open reply
            setTimeout(function(){
                console.log("REPLY");
                try {
                    // Try multiple selector approaches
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
            }, 800);

            //remove CC'd emails.
            setTimeout(function(){
                console.log("CCEMAIL");
                var removeCC = document.querySelectorAll('[aria-label="Remove tag"]')
                if(removeCC.length > 1)
                {
                    for(var x = removeCC.length-1; x > 0; x--)
                    {
                        removeCC[x].click();
                    }
                }
            },2200);
        }
        // },1500);
    }


    // ---- 4-way switch: switch to this script's responses from any other bar ----
    let crossQueueMode = false;
    let hiddenBarId = '';
    let hiddenBarLabel = '';
    const OTHER_BARS = [
        { id: 'tm-main-bar', label: 'Support' },
        { id: 'tm-tech-bar', label: 'Tech' },
        { id: 'tm-auctions-bar', label: 'Auctions' }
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
        const own = document.getElementById('tm-rcm-bar');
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
            if (tray.querySelector('#tm-switch-to-rcm')) { return; }
            const btn = document.createElement('button');
            btn.id = 'tm-switch-to-rcm';
            btn.textContent = 'Switch to RCM responses';
            Object.assign(btn.style, { backgroundColor: '#ff6600', color: 'white', border: 'none', borderRadius: '4px', padding: '6px 12px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' });
            btn.addEventListener('click', () => { crossQueueMode = true; init(true); });
            tray.appendChild(btn);
        });
    }
        setInterval(attachSwitchToNativeBars, 1000);

    // Initialize
    const init = (isOverride) => {
        console.log('Script initialized');
        crossQueueMode = !!isOverride;
        if (!isOverride) { const ownChip = document.getElementById('tm-rcm-override-chip'); if (ownChip) { ownChip.remove(); } }

// Remove any bar this script built before, so a re-run never stacks bars.
// Responsive bar: shrink the bar on smaller screens so the case stays
// visible. Compact below 1600px wide or 850px tall, full size above.
// Re-checked on resize and every second, so docking / undocking the
// monitor just works.
const TM_COMPACT_MAX_WIDTH = 1600;
const TM_COMPACT_MAX_HEIGHT = 850;
function applyResponsiveBar() {
    const bar = document.getElementById('tm-rcm-bar');
    if (!bar) { return; }
    if (!document.getElementById('tm-responsive-style')) {
        const st = document.createElement('style');
        st.id = 'tm-responsive-style';
        st.textContent = '#tm-rcm-bar.tm-compact { gap: 1px !important; padding: 2px !important; min-height: 0 !important; } #tm-rcm-bar.tm-compact .tm-response-btn { padding: 3px 7px !important; font-size: 11px !important; min-width: 0 !important; } #tm-rcm-bar.tm-compact .tm-group-label { width: 100px !important; min-width: 100px !important; }';
        document.head.appendChild(st);
    }
    const compact = window.innerWidth < TM_COMPACT_MAX_WIDTH || window.innerHeight < TM_COMPACT_MAX_HEIGHT;
    const wasCompact = bar.classList.contains('tm-compact');
    bar.classList.toggle('tm-compact', compact);
    bar.style.maxHeight = compact ? '45vh' : '';
    bar.style.overflowY = compact ? 'auto' : '';
    if (compact !== wasCompact) { shiftSidebar(); }
}
const oldBar = document.getElementById('tm-rcm-bar');
if (oldBar) {
    oldBar.remove();
}

// Create response buttons container
const container = document.createElement('div');
container.id = 'tm-rcm-bar';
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

// Create each labeled button group
config.buttonGroups.forEach(group => {

    const row = document.createElement('div');

Object.assign(row.style, {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    gap: '3px'
});

    // Group label
    const label = document.createElement('div');
    label.textContent = group.name;
    label.className = 'tm-group-label';

Object.assign(label.style, {
    width: '145px',
    minWidth: '145px',
    fontSize: '11px',
    fontWeight: 'bold',
    color: group.labelColor || '#333',
    textAlign: 'right',
    paddingRight: '8px'
});

    row.appendChild(label);

    // Button area
    const buttonRow = document.createElement('div');

Object.assign(buttonRow.style, {
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '3px',
    flex: '1'
});

group.buttons.forEach(buttonConfig => {
    buttonRow.appendChild(createButton({
        ...buttonConfig,
        backgroundColor: group.backgroundColor,
        hoverColor: group.hoverColor
    }));
});

    row.appendChild(buttonRow);
    container.appendChild(row);
});

document.body.insertBefore(container, document.body.firstChild);

// Unpin #page-sidebar (Paragon pins it at top: 71px, so it stayed still
// while the rest of the page moved) and shift it down by the bar's height,
// so the whole page moves as one. A MutationObserver keeps this applied
// for the life of the case, since Paragon can reset the sidebar later.
const shiftSidebar = () => {
    const bar = document.getElementById('tm-rcm-bar');
    const sidebar = document.getElementById('page-sidebar');
    if (!bar || !sidebar || bar.offsetHeight <= 0) {
        return false;
    }
    if (sidebar.dataset.tmOriginalTop === undefined) {
        const currentTop = parseInt(sidebar.style.top, 10);
        sidebar.dataset.tmOriginalTop = isNaN(currentTop) ? '71' : String(currentTop);
    }
    const originalTop = parseInt(sidebar.dataset.tmOriginalTop, 10);
    const newTop = (originalTop + bar.offsetHeight) + 'px';
    if (sidebar.style.top !== newTop) {
        sidebar.style.top = newTop;
    }
    if (sidebar.style.position !== 'absolute') {
        sidebar.style.position = 'absolute';
    }
    const grid = document.querySelector('.dvr-grid_GL0L3, [class*="dvr-grid"]');
    if (grid && grid.style.marginTop) {
        grid.style.marginTop = '';
    }
    return true;
};
shiftSidebar();
applyResponsiveBar();
if (!window.__tmResponsiveInterval) {
    window.__tmResponsiveInterval = true;
    setInterval(applyResponsiveBar, 1000);
}
if (!window.__tmRcmSidebarObserver) {
    window.__tmRcmSidebarObserver = new MutationObserver(function() {
        shiftSidebar();
    });
    window.__tmRcmSidebarObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style'],
        childList: true,
        subtree: true
    });
}
if (!window.__tmRcmSidebarResize) {
    window.__tmRcmSidebarResize = true;
    window.addEventListener('resize', function() { shiftSidebar(); applyResponsiveBar(); });
}

        //Lock Case on load (old)
        // setTimeout(function() {
        // var lockButton = document.querySelectorAll('[label="Lock Case"]')[0]
        //   lockButton.click();
        // }, 500);

        //Only lock case for your queue
        setTimeout(function(){
            if (crossQueueMode) { return; }
            try
            {
                var myQueue = "rcm-support@amazon.com"; // RCM queue only
                var p = document.getElementsByClassName("label");
                var currentQueue = p[2].nextElementSibling;
                if(currentQueue.textContent === myQueue)
                {
                    setTimeout(function(){
                        AfterLock()
                    },1000);
                }
                else
                {
                    init();
                }
            }
            catch(e)
            {
                console.log(e);
            }
        },1000);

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
                waitForQueueGate(init);
            }, 1500);
        }
    }
    // Setup URL change detection
    function setupUrlChangeDetection() {
        // History API changes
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

        // Navigation events
        window.addEventListener('popstate', handleUrlChange, false);
        window.addEventListener('hashchange', handleUrlChange, false);

        // DOM changes observer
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


    // =============================================
    // AUTO-EXPAND INITIAL CORRESPONDENCE (NEW CASES ONLY)
    // =============================================
    function autoExpandInitialCorrespondence() {
        // Use MutationObserver to wait for the correspondence section to fully load
        const observer = new MutationObserver((mutations, obs) => {
            // Look for the correspondence body container
            const correspondenceBody = document.querySelector('.body_RioZc');
            if (!correspondenceBody) return; // Not loaded yet

            // Get all correspondence row headers
            const headerButtons = correspondenceBody.querySelectorAll('button[data-paragon-element-id^="correspondence-row-"][data-paragon-element-id$="-header"]');
            if (headerButtons.length === 0) return; // Rows not loaded yet

            // Only auto-expand if exactly 1 correspondence (new case)
            if (headerButtons.length === 1) {
                const firstHeader = headerButtons[0];
                const rowContainer = firstHeader.closest('[class^="row_"]');
                const expander = rowContainer ? rowContainer.querySelector('[class^="expander_"]') : null;

                // Only click if currently collapsed (no "expanded" in class list)
                if (expander && !expander.className.includes('expanded')) {
                    console.log('[Relay Script] New case detected (1 correspondence) - auto-expanding initial message');
                    firstHeader.click();
                }
            } else {
                console.log('[Relay Script] Case has ' + headerButtons.length + ' correspondences - skipping auto-expand');
            }

            // Done - disconnect the observer
            obs.disconnect();
        });

        // Observe the entire document for changes until correspondence loads
        observer.observe(document.body, { childList: true, subtree: true });

        // Safety timeout - stop observing after 15 seconds
        setTimeout(() => observer.disconnect(), 15000);
    }




    // Queue gate: only activate when the case's Queue field is this script's
    // queue. This is what lets both scripts stay enabled at the same time
    // without showing two bars.
    const allowedQueueValues = new Set([
        "rcm-support@amazon.com" // RCM support queue only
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
                console.log('[RCM script] Queue gate: queue is not an allowed queue (rcm-support only), not activating (switch is in the native bar).');
                return;
            }
            attempts++;
            if (attempts < 30) {
                setTimeout(check, 500);
            } else {
                console.log('[RCM script] Queue gate: queue is not an allowed queue (rcm-support only), not activating (switch is in the native bar).');
            }
        };
        check();
    }

    // Initialize everything
    function initialize() {
        setupUrlChangeDetection();
        waitForQueueGate(function() {
            init();
            autoExpandInitialCorrespondence();
        });
    }

    // Wait for DOM to be fully loaded
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initialize);
    } else {
        initialize();

    }
    //end of init

})();
