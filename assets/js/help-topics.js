/* ==========================================================================
   MSC Workforce — Help: every question and its answer (31 Dec 2026)
   The Help button (app.js) lists these, searches them and opens one at a time.

   To change an answer, edit the words here. To add one, copy a line:
     { q: 'the question',
       a: ['step 1', 'step 2'],          the steps, in order (**bold** = a button or a name on the screen)
       note: 'one extra line',           optional
       open: 'meetings',                 the screen "Open it for me" goes to (a key from APP.nav), or
       href: 'register.html#photo',      an address of the app; leave both out for no button
       also: 'words people may type',    optional: other words for the search
       can: 'postAnnouncements' }        optional: only people with this permission (APP.permissions), or
       roles: ['dept_head']              only these roles; a question whose screen isn't in
                                         someone's menu is hidden from them by itself.
   ========================================================================== */
window.HELP_TOPICS = [
  { group: 'My account and profile', icon: 'user', items: [
    { q: 'How do I change my photo?', a: ['Open **My Profile** and tap **Change photo**.', 'You see your current photo first. Tap **Change photo** to choose another one.', 'Move, zoom or turn it until your face fills the ring, then tap **Use this photo**.'], note: 'The Workers’ Directorate checks every new photo.', href: 'register.html#photo', also: 'picture image upload selfie camera' },
    { q: 'How do I delete my photo?', a: ['Open **My Profile** and tap **Change photo**.', 'Tap **Delete** under your photo, then confirm.'], note: 'Your Worker ID can’t be opened without a photo. Add a new one to bring it back.', href: 'register.html#photo', also: 'remove picture' },
    { q: 'How do I change my title?', a: ['Open **My Profile**.', 'Under **Personal details**, choose from the **Title** list: Bro., Sis., Dcn., Dcns., Pst. and others.'], note: 'It saves by itself and changes on your Worker ID too.', open: 'profile', also: 'pastor deacon deaconess bro sis elder', worker: 1 },
    { q: 'How do I correct my name, phone number or address?', a: ['Open **My Profile** to see what we have.', 'Tell the Workers’ Directorate what is wrong. They can put it right for you.'], open: 'profile', also: 'edit details email wrong update', worker: 1 },
    { q: 'How do I see my department, team and position?', a: ['Open **My Profile** and go down to **Where I serve**.', 'It shows your department, team, position and registration number.'], href: 'profile.html#service', also: 'where i serve role hod', worker: 1 },
    { q: 'How do I hide my photo from other workers?', a: ['Open **My Profile** and go to **My privacy choices**.', 'Turn off **Show my photo to workers in my department**.'], note: 'Your leaders and the Workers’ Directorate can still see it.', href: 'profile.html#privacy', also: 'private privacy', worker: 1 },
    { q: 'How do I change my password?', a: ['Open the menu and tap **Sign out**.', 'On the sign-in page, tap **Forgot your password?** and type your email address.', 'Open the email we send you and choose a new password.'], also: 'forgot reset login sign in' },
    { q: 'How do I sign out?', a: ['On a phone, tap **More** at the bottom. On a computer, use the menu on the left.', 'Tap **Sign out** at the end of the list.'], also: 'log out logout leave' }
  ] },
  { group: 'My Worker ID', icon: 'id-card', items: [
    { q: 'How do I show my Worker ID?', a: ['Open **My Worker ID**.', 'Show the card, or tap the QR code to make it fill the screen.'], note: 'Turn your screen brightness up if the scan doesn’t work.', open: 'id', also: 'card badge qr code scan' },
    { q: 'Why can’t I open my Worker ID?', a: ['It needs a photo. If you have none, tap **Add my photo**.', 'If you’re new, the Workers’ Directorate checks your details first, then releases it. We tell you when it’s ready.'], open: 'id', also: 'locked not showing missing blank' },
    { q: 'What do I do if someone copied my QR code?', a: ['Tell the Workers’ Directorate straight away.', 'They can cancel it and give you a new one.'], also: 'stolen lost security' }
  ] },
  { group: 'Meetings and events', icon: 'calendar-check', items: [
    { q: 'How do I see my meetings?', a: ['Open **Meetings**. The next one is at the top.', 'Use the **Show** list for past or cancelled ones.'], open: 'meetings', also: 'events upcoming when' },
    { q: 'How do I say if I’m coming to a meeting?', a: ['Open **Meetings** and find the meeting.', 'Tap **Attending**, **Maybe** or **Not attending**. You can change it later.'], open: 'meetings', also: 'reply rsvp respond register for event' },
    { q: 'How do I join an online meeting?', a: ['Open **Meetings** and find the meeting.', 'Tap **Join online**. The meeting opens in a new tab.'], open: 'meetings', also: 'zoom video link virtual' },
    { q: 'How do I check in by myself with my location?', a: ['Open **Meetings** when you arrive at church.', 'Under **Check in by location**, tap **I’m here**, and allow your location if your phone asks.'], note: 'It shows only when the meeting allows it. Allow it once under My privacy choices on My Profile.', open: 'meetings', also: 'attendance arrive gps present' },
    { q: 'How do I see everything on a calendar?', a: ['Open **Calendar**.', 'Choose **Month**, **Week**, **Day** or **Agenda**, then tap an event to see its details.', 'Use **Filters** to show one department or ministry.'], open: 'calendar', also: 'dates schedule' },
    { q: 'How do I put an event on my phone’s calendar?', a: ['Open **Calendar** and tap the event.', 'Tap **Add to my calendar** and open the file it gives you.'], open: 'calendar', also: 'google apple outlook export' },
    { q: 'How do I choose my meal or breakout group?', a: ['Open **Meetings** and find the event.', 'Open its meals or breakout groups, pick one, then tap **Save my choice**.'], note: 'You see these only when the event has them.', open: 'meetings', also: 'food lunch track workshop' },
    { q: 'How do I see my attendance?', a: ['Open **My Attendance**.', 'Choose a **Period**. The summary counts when you were present, late, excused or absent.', 'Each meeting is listed below it.'], open: 'my-attendance', also: 'absent present late record', worker: 1 }
  ] },
  { group: 'Serving', icon: 'clipboard', items: [
    { q: 'How do I see when I’m serving?', a: ['Open **My Schedule**.', 'Your next duty is at the top, with the time and what to do.'], open: 'schedule', also: 'duty rota roster', worker: 1 },
    { q: 'How do I confirm a duty?', a: ['Open **My Schedule** and find the duty.', 'Tap **Confirm** so your leader knows you’ll be there.'], open: 'schedule', also: 'accept rota', worker: 1 },
    { q: 'How do I ask to swap a duty?', a: ['Open **My Schedule** and find the duty.', 'Tap **Ask to swap** and say why. Your leader finds someone else.'], note: 'You stay on duty until your leader approves it.', open: 'schedule', also: 'change replace cannot make it', worker: 1 },
    { q: 'How do I see my action items from a meeting?', a: ['Open **My Schedule** and go down to **My action items**.', 'Update one when you’ve done it.'], open: 'schedule', also: 'task to do', worker: 1 },
    { q: 'How do I offer to volunteer?', a: ['Open **Volunteer**.', 'Under **Help needed**, tap **Offer to help** on the one you like.', 'The organiser answers, and you get a notification.'], open: 'volunteer', also: 'help serve' },
    { q: 'How do I withdraw from volunteering?', a: ['Open **Volunteer** and go to **My volunteering**.', 'Tap **Withdraw** beside it.'], open: 'volunteer', also: 'cancel stop' }
  ] },
  { group: 'News, messages and birthdays', icon: 'megaphone', items: [
    { q: 'How do I read announcements?', a: ['Open **Announcements**. Pinned ones come first.', 'Tap **Noted** to say you’ve read it.'], open: 'announcements', also: 'news noted' },
    { q: 'How do I ask a question about an announcement?', a: ['Open **Announcements** and find it.', 'Tap **Comment**, write your question and send it. Tap **Reply** to answer someone.'], open: 'announcements', also: 'comment reply' },
    { q: 'How do I tag someone?', a: ['Start a comment or reply and type **@**.', 'Pick the person from the list. They get a notification.'], open: 'announcements', also: 'mention @' },
    { q: 'How do I answer a message?', a: ['Open **Messages** and tap the message.', 'Write your answer at the bottom and send it.'], note: 'In a one-to-one message, only the two of you can read it.', open: 'messages', also: 'chat reply inbox' },
    { q: 'How do I edit or delete what I wrote?', a: ['**Press and hold** your message, comment or wish. On a computer, right-click it.', 'Choose **Edit** or **Delete**.'], note: 'You can edit for 15 minutes. After that you can still delete.', open: 'messages', also: 'change correct mistake remove comment reply birthday whatsapp' },
    { q: 'How do I wish someone a happy birthday?', a: ['Open **Birthdays**.', 'Tap one of the ready wishes, or write your own and add an emoji.'], note: 'You can write to people in your own department.', open: 'birthdays', also: 'celebrate greeting emoji' },
    { q: 'How do I see who I serve with?', a: ['Open **My Colleagues**.', 'Look through your departments, or type a name in **Find someone**. Tap a photo to see it larger.'], open: 'colleagues', also: 'people team members' }
  ] },
  { group: 'Notifications and the app', icon: 'bell', items: [
    { q: 'How do I see my notifications?', a: ['Tap the bell at the top right. The number shows how many are new.', 'Tap one to open it, or **Mark all as read** to clear the number.'], open: 'notifications', also: 'alerts badge counter bell' },
    { q: 'How do I get alerts on my phone?', a: ['Open **Notifications** and go down to **Alerts on this device**.', 'Tap **Turn on alerts**, then **Allow** when your phone asks.'], note: 'On an iPhone, install the app on the Home Screen first.', open: 'notifications', also: 'push pop up sound' },
    { q: 'How do I choose email or app notifications?', a: ['Open **My Profile** and go to **How should we tell you?**', 'Each kind has two switches, App and Email. Turn on what you want.'], href: 'profile.html#notify', also: 'stop emails unsubscribe settings' },
    { q: 'How do I change to dark or light mode?', a: ['Open **Settings**.', 'Under **Theme**, choose **Light**, **Dark** or **Same as device**.'], open: 'settings', also: 'theme colour color night black' },
    { q: 'How do I install the app?', a: ['Open **My Profile** and go to **Use MSC Workforce as an app**.', 'Tap **Install the app** and follow the steps for your phone.'], note: 'If you can’t see it, the app is already installed.', href: 'profile.html#install-app', also: 'download home screen android iphone icon' },
    { q: 'Does the app work without internet?', a: ['Your Worker ID and pages you’ve opened before still open.', 'You need internet to save or send anything.'], also: 'offline data network' },
    { q: 'How do I read guides and resources?', a: ['Open **Resources and SOPs**.', 'Choose a department or type in **Search**, then tap the guide to open it.'], open: 'resources', also: 'documents manual training sop' }
  ] },
  { group: 'Payments and merchandise', icon: 'wallet', items: [
    { q: 'How do I see what I owe or have paid?', a: ['Open **Payments**.', 'Each event with a fee shows what you’ve paid and what is left. Tap **Receipt** to see or print a receipt.'], note: 'You pay the organiser at church. No money is taken in the app.', open: 'payments', also: 'fee money receipt pay' },
    { q: 'How do I order merchandise?', a: ['Open **Merchandise** and tap an item.', 'Choose the size and how many, then tap **Add to cart**.', 'Tap **Cart**, check it, then tap **Place order**.'], note: 'You pay and collect it at church.', open: 'merchandise', also: 'shop buy t-shirt cap mug' },
    { q: 'How do I cancel an order?', a: ['Open **Merchandise** and go to **My orders**.', 'Tap **Cancel this order**. You can do this until it’s paid.'], open: 'merchandise', also: 'refund return' }
  ] },
  { group: 'For leaders', icon: 'users', items: [
    { q: 'How do I create a meeting or event?', a: ['Open **Events** and tap **New event**.', 'Fill in the title, whose event it is, who is invited, where, and the date and time.', 'Keep **Publish now** ticked, then tap **Save event**. Everyone invited is told.'], open: 'events', also: 'schedule add plan', can: 'manageEvents' },
    { q: 'How do I make a meeting repeat?', a: ['Open **Events** and tap **New event**.', 'Under **Repeats**, choose every week, every month or another choice, then save.'], open: 'events', also: 'weekly monthly recurring', can: 'manageEvents' },
    { q: 'How do I change or cancel an event?', a: ['Open **Events** and find it.', 'Tap **Edit** to change it, or tap **More**, then **Cancel event**, and give the reason. Everyone invited is told.'], open: 'events', also: 'reschedule delete postpone', can: 'manageEvents' },
    { q: 'How do I see who is coming?', a: ['Open **Events** and find the event.', 'Tap **Replies** to see who is attending, who isn’t, and who hasn’t answered.'], open: 'events', also: 'rsvp responses', can: 'manageEvents' },
    { q: 'How do I check people in?', a: ['Open **Attendance**, then **Check In**, and choose the session.', 'Tap **Start camera** and point it at the person’s Worker ID.', 'If they don’t have it, find them by name under **Find a person**.'], open: 'checkin', also: 'scan qr attendance mark present' },
    { q: 'How do I correct someone’s attendance?', a: ['Open **Attendance** and choose the session.', 'Find the person, tap **Change status**, choose the right one and tap **Save**.'], open: 'attendance', also: 'absent excused late mark' },
    { q: 'How do I make a duty roster?', a: ['Open **Duty rosters** and tap **New roster**.', 'Choose the group and the service, then add the positions and the people.', 'Publish it. Everyone on it is told.'], open: 'duties', also: 'rota schedule assign' },
    { q: 'How do I approve a duty swap?', a: ['Open **Duty rosters** and open the roster with a swap request.', 'Tap **Approve swap** and choose who takes the duty, or **Decline**.'], open: 'duties', also: 'change replace' },
    { q: 'How do I post an announcement?', a: ['Open **Announcements** and tap **Write announcement**.', 'Write it, choose who it’s for, then tap **Post announcement**.'], open: 'announcements', also: 'news publish tell everyone', can: 'postAnnouncements' },
    { q: 'How do I send a message to my department or one person?', a: ['Open **Messages** and tap **New message**.', 'Choose the group or the person, write it and tap **Send**.'], open: 'messages', also: 'chat write group', can: 'postAnnouncements' },
    { q: 'How do I share something on WhatsApp?', a: ['Find the announcement or event.', 'Tap **Share**. WhatsApp opens with the words ready; choose who to send it to.'], open: 'announcements', also: 'send link', can: 'postAnnouncements' },
    { q: 'How do I ask for volunteers?', a: ['Open **Volunteer** and go to **Events you organize**.', 'Choose the event, tap **Open**, then add what help is needed and how many people.', 'When someone offers, tap **Accept**.'], open: 'volunteer', also: 'help slots', can: 'manageEvents' },
    { q: 'How do I find a worker?', a: ['Open **Workers’ Directory**.', 'Start typing a name. Use **Filters** for a department, team or status.', 'Tap the person to see their page.'], open: 'directory', also: 'search member phone' },
    { q: 'How do I choose my assistant head of department?', a: ['Open **Workers’ Directory** and tap the person.', 'Tap **Make my assistant**. To undo it, tap **Remove as assistant**.'], open: 'directory', also: 'ahod deputy', roles: ['dept_head'] },
    { q: 'How do I add or change teams?', a: ['Open **Teams**.', 'Tap **Add team** under the department, or **Edit** to change its name or leader.'], open: 'teams', also: 'team lead leader', can: 'manageTeams' },
    { q: 'How do I sell something in our shop?', a: ['Open **Merchandise** and tap the button to manage the shop.', 'Add an item with its picture, price and stock.'], note: 'Orders and payments for your shop are on the same screen.', open: 'merchandise', also: 'add item upload product', can: 'sellMerchandise|manageMerchandise' },
    { q: 'How do I add a guide or resource?', a: ['Open **Resources and SOPs**.', 'Tap **Add resource** under the department, fill it in and save.'], open: 'resources', also: 'document sop upload', can: 'manageResources' },
    { q: 'How do I see attendance figures and charts?', a: ['Open **Statistics** for the charts. Tap any part of a chart to see its numbers.', 'Under **Time**, choose this year, last year or the last few months.', 'Open **Reports** for one event, or across events, and print it.'], open: 'statistics', also: 'report graph pie bar analytics' },
    { q: 'How do I print or download a report?', a: ['Open **Reports** and choose **One event** or **Across events**.', 'Open the report, then print it or save it as a file.'], open: 'reports', also: 'export pdf excel csv' }
  ] },
  { group: 'For the Workers’ Directorate', icon: 'shield', items: [
    { q: 'Where are past events and old announcements?', a: ['Open **Events** and tap **Past**.', 'For announcements, open **Announcements**, go to **Manage announcements** and choose **Ended** under **Show**. You see what was said and every comment.'], open: 'events', also: 'history completed ended comments january', roles: ['directorate'] },
    { q: 'How do I let new workers register?', a: ['Open **Data Call**.', 'Copy the **Workforce code**, or tap **Share on WhatsApp**.', 'They register with the code, and you approve them.'], open: 'datacall', also: 'invite code link join' },
    { q: 'How do I change the workforce code?', a: ['Open **Data Call** and tap **Change the code**.', 'Type your own or tap **Generate**, then tap **Save code**.'], note: 'A code works for 30 days. The old one stops at once.', open: 'datacall', also: 'expire new code' },
    { q: 'How do I approve a new worker?', a: ['Open **Registrations to review** and tap **Review** beside the person.', 'Check their details, then approve, ask for more information, or don’t approve.', 'We tell them by email.'], open: 'registrations', also: 'accept registration pending' },
    { q: 'How do I release a Worker ID?', a: ['Open **Registrations to review**. People who have finished are at the top.', 'Tap **Check and release**, look at the card, then release it.'], note: 'If the photo isn’t right, tap Take photo down and say why.', open: 'registrations', also: 'id card photo check' },
    { q: 'How do I make someone a head of department?', a: ['Open **Workers’ Directory** and tap the person.', 'Tap **Make a leader** or **Change position**, choose the position and save.'], note: 'Their access and their Worker ID change by themselves.', open: 'directory', also: 'hod minister in charge ahod leader promote', can: 'manageAccess' },
    { q: 'How do I make someone else a Directorate member?', a: ['Open **Admins and Access**.', 'Tap **Give access**, choose the person and **Directorate**, then tick the box to confirm.', 'They’re told by email. The next time they sign in, they set up a code on their phone.'], note: 'Only the first Directorate account can add or remove a Directorate member, and nobody can remove the first account. They need to be registered in the app first.', open: 'admins', also: 'super admin super administrator add directorate' },
    { q: 'How do I give a pastor or attendance officer access?', a: ['Open **Admins and Access**.', 'Under **Other church-wide access**, tap **Give access** and choose the person.', 'To take it away, tap **Remove** beside their name.'], open: 'admins', also: 'admin role permission remove it administrator' },
    { q: 'How do I suspend a worker or mark them on leave?', a: ['Open **Workers’ Directory** and tap the person.', 'Tap **Change status**, choose the status and give the reason. They’re told by email.'], open: 'directory', also: 'inactive former remove deactivate', can: 'setFormer' },
    { q: 'How do I add or change a department?', a: ['Open **Departments**.', 'Tap **Add department**, or **Edit** beside one.'], note: 'Deactivate a department you no longer use. Nothing is deleted.', open: 'departments', also: 'new unit', can: 'manageDepartments' },
    { q: 'How do I fix someone registered twice?', a: ['Open **Duplicate Records** and tap **Compare**.', 'Choose **Different people**, or merge the two records into one.'], note: 'A merge can be undone from Merge history.', open: 'duplicates', also: 'double same person merge' },
    { q: 'How do I add my own date of birth, phone and address?', a: ['Open **My Profile**.', 'Tap **Add my details** (or **Edit my details**), fill in what you want and save.'], note: 'Only you can see them. Your name also goes on your Worker ID.', open: 'profile', also: 'birthday my details personal information update edit name', roles: ['directorate'] },
    { q: 'Who was suspended or on leave this year?', a: ['Open **Statistics** and go to **Suspended or on leave**.', 'It shows each person, how long, why, and how often they come since.'], open: 'statistics', also: 'suspension suspended leave break month', roles: ['directorate'] },
    { q: 'How do I get my own Worker ID?', a: ['Add your photo on **My Profile**.', 'Open **My Worker ID** and type the name for the card.'], open: 'id', also: 'directorate card', roles: ['directorate'] },
    { q: 'How do I see who did what in the app?', a: ['Open **Activity History**.', 'Type a name, or choose a kind and a time.'], note: 'Only the Directorate can see it. Nobody can change or delete it.', open: 'activity', also: 'log audit changes record track history' },
    { q: 'How do I change the app’s settings?', a: ['Open **Settings**.', 'Tap **Change** beside a setting. **Recent changes** shows who changed what.'], open: 'settings', roles: ['directorate', 'it_admin'], also: 'reminder currency time zone' }
  ] }
];
