(function () {
    "use strict";
    const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
    const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn) };
    /* Which page is this? index.html is "client", owner.html is "owner". Same code, different screens. */
    const MODE = document.body.dataset.mode === 'owner' ? 'owner' : 'client';
    const VIEWS = MODE === 'owner' ? ['owner', 'book'] : ['book', 'manage'];
    const HOME = VIEWS[0];
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const pad = n => String(n).padStart(2, '0');
    /* Anything that comes from the database is untrusted. These keep it from becoming HTML or code. */
    const nz = v => Number.isFinite(+v) ? +v : 0;
    const ST_OK = ['held', 'confirmed', 'expired', 'cancelled', 'completed', 'no_show'];
    const idOk = id => /^RP-[A-Z0-9]{4,10}$/.test(String(id || ''));
    const SITE = (/^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) ? location.origin : 'https://recoverplusbintulu.netlify.app';
    const PAY_INFO = '';   // e.g. 'Pay by DuitNow / bank transfer: ...'. Added to the Hold message when not empty.
    const KEEP_DEAD_DAYS = 2, KEEP_DONE_DAYS = 90;   // how long cancelled/expired and finished bookings are kept

    /* ---------- BM / EN toggle ---------- */
    let LANG = 'en';
    try { if (localStorage.getItem('rp_lang') === 'ms') LANG = 'ms'; } catch (e) { }

    const I18N = {
        en: {
            pageTitle: 'Recover+ booking',
            brandSub: 'Bintulu · Deep Tissue & Sports Massage',
            importantBadge: 'Important',
            payAlert: 'Deposit RM30 is paid through WhatsApp. Balance payment is done after massage (with masseur therapist).',
            stationLabel: 'Station location',
            outcallLabel: 'Outcall to my place',
            outcallNote: 'Inform Location through WhatsApp',
            lblName: 'Name', phName: 'e.g. Aiman',
            lblPhone: 'WhatsApp number', phPhone: 'e.g. 012 345 6789',
            lblAddr: 'Outcall address', phAddr: 'House number, street, area',
            lblNotes: 'Sore or injured areas (optional)', phNotes: 'e.g. right calf tight after run',
            holdBtnDefault: 'Hold this slot',
            findNote: 'Your code is in the confirmation message, like RP-4F7K. In the real version this is a private link, so there is nothing to type.',
            today: 'Today', free: 'free', full: 'full', passed: 'Passed', dayFull: 'Day full',
            closed: 'Closed', onHold: 'On hold', booked: 'Booked', noSessions: 'No sessions on this day.',
            slotLost: 'That time was just taken. Please pick another.',
            bookAhead: m => 'Book ' + m + 'm ahead', pastCutoff: h => 'Past ' + h + 'h cutoff',
            outcallPastCutoff: h => 'Outcall · past ' + h + 'h cutoff', until: t => 'until ' + t,
            pickTime: 'Pick a time to continue.', pickTimeStation: loc => 'Pick a time to continue · Station: ' + loc,
            holdBtn: m => 'Hold this slot for ' + m + ' min', addBtn: 'Add to schedule',
            copied: 'Copied', copyFallback: 'Press and hold to copy the selected text', slotReleased: 'Slot released',
            enterName: 'Please enter your name.',
            enterPhone: 'Please enter a valid WhatsApp number, for example 012 345 6789.',
            enterAddr: 'Please enter the outcall address.',
            holdTitle: m => 'Hold this slot for ' + m + ' minutes?', holdConfirm: 'Hold slot',
            ownerAddTitle: 'Add booking to schedule?', ownerAddConfirm: 'Add booking',
            slotHeldTitle: 'Slot held',
            slotHeldNote: (heldAt, m, dep) => 'Held on <b>' + heldAt + '</b> for ' + m + ' minutes. Send the ' + dep + ' deposit directly to Recover+ to confirm—the owner will mark it paid once received.',
            releaseSlot: 'Release slot', bookedTitle: 'You are booked', addedTitle: 'Added to the schedule',
            manageBtn: 'Manage this booking', makeAnother: 'Make another booking',
            backOwner: 'Back to Owner', addAnother: 'Add another',
            copyCode: 'Copy code', sendOwner: 'Send to Recover+', msgOwner: 'Message Recover+',
            status: { held: 'On hold', confirmed: 'Confirmed', expired: 'Expired', cancelled: 'Cancelled', completed: 'Done', no_show: 'No-show' },
            rules: c => [
                money(c.deposit) + ' deposit holds your slot. It counts toward the price.',
                'An unpaid hold is released after ' + c.hold + ' minutes.',
                'Cancel for free until ' + c.cutoffH + ' hours before. After that, or if you do not show up, the deposit is not refunded.',
                'Late arrivals still end at the booked time.',
                'Outcalls need ' + c.outcallNoticeH + ' hours notice and +' + money(c.outcallFee) + '.'
            ],
            days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
            months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
            svcNote: { deep: '90 Minutes, free PNF stretching included', sports: '60 Minutes, for recovery after training' },
            kv: { service: 'Service', when: 'When', heldAt: 'Held at', where: 'Where', price: 'Price', code: 'Code', status: 'Status', heldOn: 'Held on' },
            openMap: 'Open map', outcallTag: 'Outcall',
            ownerBannerNotice: 'Tue, Fri & Sat at 8:00 PM: studio station is Jepak only. Outcall is available anywhere in Bintulu.',
            ownerBannerEve: 'On Tue, Fri & Sat: Kidurong, Jepak & Outcall are open before 8:00 PM. At 8:00 PM, only Jepak or Outcall (anywhere in Bintulu) is available.',
            tabBook: 'Book', tabManage: 'My booking', secService: 'Service',
            secWhen: 'Day and time', secDetails: 'Your details', secRules: 'Booking rules',
            findTitle: 'Find your booking', findBtn: 'Find',
            closedDay: 'closed', bookedCount: n => n + ' booked', allDay: 'All day',
            nothingBooked: 'Nothing booked or blocked. Clients can book every open slot on this day.',
            blockWholeDay: 'Block whole day', wholeDayBlocked: 'Whole day already blocked',
            searchResults: q => 'Search results for "' + q + '"',
            noMatch: q => 'No booking matches "' + q + '".',
            confirmDefaultTitle: 'Please confirm', cancelBtn: 'Cancel', confirmBtn: 'Confirm',
            releaseHeldBody: 'It will become available to other clients immediately.',
            releaseHeldTitle: 'Release this held slot?',
            finalCancelBody: id => 'Cancel booking ' + id + ' and release this slot?',
            finalCancelTitle: 'Final cancellation', finalCancelBtn: 'Cancel booking',
            fatalTitle: 'Cannot connect right now',
            fatalBody: 'The booking system could not reach its database. Check your internet, turn off any ad-blocker for this site, then refresh. Nothing has been booked.',
            fatalWa: 'Message Recover+ on WhatsApp',
            errStateChanged: 'This booking was just changed by someone else. Check its new status.',
            errMissing: 'That booking no longer exists.',
            errSlotTaken: 'That time has since been taken by another booking.',
            errTimeout: 'Connection took too long. Check your signal and try again.',
            errSave: 'Could not save. Try again.',
            errOffline: 'You appear to be offline. Reconnect and try again.',
            errDbReach: 'Cannot reach the booking database right now.',
            errClock: 'Could not save. Please set your phone date and time to automatic, then try again.',
            errBadRequest: 'Could not process your request. Please check your details and try again.',
            errBadCode: 'That code does not look right. It looks like RP-AB12CD.',
            errNotFound: 'No booking found with that code. Check the code in your WhatsApp confirmation.',
            errLookup: 'Could not look up that booking right now.',
            errTooLate: 'Too late to change this online.',
            errIdleLock: 'Signed out automatically after 15 minutes of inactivity.',
            errAuthMissing: 'Firebase Auth is not loaded. Refresh the page.',
            errAuthCreds: 'Enter both your email and password.',
            errAuthInvalid: 'Incorrect email or password.',
            errAuthEmail: 'Please enter a valid email address.',
            errAuthRate: 'Too many attempts. Wait a minute and try again.',
            errAuthFail: 'Sign in failed. Please try again.',
            errResetNeedEmail: 'Enter your email above first, then tap Forgot password.',
            resetSent: email => 'Password reset link sent to ' + email,
            activeHoldExists: id => 'You already have an active hold (' + id + '). Release it first or wait for it to expire.',
            holdCooldown: secs => 'Please wait ' + secs + 's before holding another slot.',
            depositConfirmedToast: 'Deposit received! Your booking is now CONFIRMED.',
            releasedByOwnerToast: 'Your slot was released by Recover+. It is available to book again.',
            holdExpiredTitle: 'Hold expired',
            holdExpiredBody: (heldLabel, mins, dep) => 'Held on <b>' + heldLabel + '</b> for ' + mins + ' minutes. The timer ran out, so the slot was released automatically. No deposit was taken.',
            pickAgain: 'Pick a time again',
            releasedByOwnerTitle: 'Slot released by owner',
            releasedByOwnerBody: id => 'Your booking (' + id + ') was released by Recover+. The time slot is now open again—please book a new time or message us on WhatsApp.',
            slotReleasedTitle: 'Slot released',
            slotReleasedBody: 'The slot is free again for other clients.',
            bookAnother: 'Book another time',
            forClientsNote: 'Information for clients:',
            manageHeldNote: 'This slot is on hold. Send the deposit to Recover+ to confirm it, or release it if you no longer want it.',
            releaseThisHold: 'Release this hold',
            cancelPromptBold: 'Release this slot?',
            cancelPromptRest: ' The deposit stays with Recover+ as credit for a future session.',
            cancelConfirmYes: 'Yes, release my slot',
            cancelKeep: 'Keep it',
            cancelAndRelease: 'Cancel and release slot',
            manageRescheduleNote: h => 'Need a different time? Message Recover+ on WhatsApp. Free cancellation until ' + h + ' hours before the session.',
            whyNotFound: 'Booking not found.',
            whyHeld: 'This slot is currently on a temporary hold. Wait for the owner to confirm your deposit, or wait for the hold timer to expire.',
            whyFinished: st => 'This booking is already ' + st.replace('_', ' ') + '.',
            whyStarted: 'This session has already started.',
            whyCutoff: h => 'Your session is less than ' + h + ' hours away, so it can no longer be changed online. Please message the therapist.',
            tpl: {
                hold: (first, when, svc, whereShort, holdMins, heldAt, dep, pay) => 'Hi ' + first + ', slot *' + when + '* (' + svc + ', ' + whereShort + ') is held for you for *' + holdMins + ' minutes* (held ' + heldAt + '). Please send the ' + dep + ' deposit directly to Recover+—once confirmed by the owner, your booking is locked in.' + (pay ? ' ' + pay : '') + ' Thank you!',
                confirm: (first, svc, when, whereConfirmed, dep, bal, id, cutoffH, site) => '*CONFIRMED* — ' + first + ', your ' + svc + ' is booked.\n- When: ' + when + '\n- Location: ' + whereConfirmed + '\nDeposit ' + dep + ' received. Balance ' + bal + ' on the day.\nBooking code: *' + id + '*\nNeed to cancel? Use ' + site + '/?code=' + id + ' up to ' + cutoffH + ' hours before. Within ' + cutoffH + ' hours or a no-show, the deposit is not refunded. See you! — *Recover+*',
                cancel: (first, id, cutoffH, site) => 'Hi ' + first + ', to cancel, open ' + site + '/?code=' + id + ', tap My booking and enter code ' + id + '. Your slot is released straight away, no need to message me. Cancelled ' + cutoffH + '+ hours before: deposit kept as credit. Inside ' + cutoffH + ' hours: deposit is not refundable. Hope to see you another time!',
                late: (first, when, cutoffH) => 'Hi ' + first + ', sorry, your session (' + when + ') is within ' + cutoffH + ' hours, so the deposit cannot be refunded. Please message me if you need to discuss options.',
                expired: (first, when, dep, site) => 'Hi ' + first + ', your held slot for ' + when + ' was released because the ' + dep + ' deposit was not received in time. It is open to others now. Still want it? Book again at ' + site + '/#book (subject to availability).',
                released: (first, id, when, site) => 'Hi ' + first + ', your booking ' + id + ' (' + when + ') has been released and the slot is open again. If you would like another time, book at ' + site + '/#book or message me here.',
                reminder: (first, svc, when, whereRem, id, cutoffH, site) => 'Reminder: ' + first + ', your ' + svc + ' is on ' + when + ' at ' + whereRem + '. Need to cancel? ' + site + '/?code=' + id + ' (free until ' + cutoffH + ' hours before).'
            }
        },
        ms: {
            pageTitle: 'Tempahan Recover+',
            brandSub: 'Bintulu · Deep Tissue & Sports Massage',
            importantBadge: 'Penting',
            payAlert: 'Deposit RM30 dibayar melalui WhatsApp. Baki bayaran dibuat selepas urutan (dengan juruterapi).',
            stationLabel: 'Lokasi stesen',
            outcallLabel: 'Outcall ke lokasi saya',
            outcallNote: 'Maklumkan lokasi melalui WhatsApp',
            lblName: 'Nama', phName: 'cth. Aiman',
            lblPhone: 'Nombor WhatsApp', phPhone: 'cth. 012 345 6789',
            lblAddr: 'Alamat outcall', phAddr: 'No. rumah, jalan, kawasan',
            lblNotes: 'Bahagian lenguh atau cedera (pilihan)', phNotes: 'cth. betis kanan tegang selepas larian',
            holdBtnDefault: 'Simpan slot ini',
            findNote: 'Kod anda ada dalam mesej pengesahan, seperti RP-4F7K. Dalam versi sebenar ini pautan peribadi, jadi tidak perlu ditaip.',
            today: 'Hari ini', free: 'kosong', full: 'penuh', passed: 'Sudah berlalu', dayFull: 'Hari penuh',
            closed: 'Tutup', onHold: 'Ditahan', booked: 'Ditempah', noSessions: 'Tiada sesi pada hari ini.',
            slotLost: 'Masa itu baru sahaja diambil. Sila pilih masa lain.',
            bookAhead: m => 'Tempah ' + m + ' minit awal', pastCutoff: h => 'Melepasi had ' + h + ' jam',
            outcallPastCutoff: h => 'Outcall · melepasi had ' + h + ' jam', until: t => 'hingga ' + t,
            pickTime: 'Pilih masa untuk teruskan.', pickTimeStation: loc => 'Pilih masa untuk teruskan · Stesen: ' + loc,
            holdBtn: m => 'Simpan slot ini (' + m + ' min)', addBtn: 'Tambah ke jadual',
            copied: 'Disalin', copyFallback: 'Tekan dan tahan untuk menyalin teks yang dipilih', slotReleased: 'Slot telah dilepaskan',
            enterName: 'Sila masukkan nama anda.',
            enterPhone: 'Sila masukkan nombor WhatsApp yang sah, contohnya 012 345 6789.',
            enterAddr: 'Sila masukkan alamat outcall.',
            holdTitle: m => 'Simpan slot ini selama ' + m + ' minit?', holdConfirm: 'Simpan slot',
            ownerAddTitle: 'Tambah tempahan ke jadual?', ownerAddConfirm: 'Tambah tempahan',
            slotHeldTitle: 'Slot ditahan',
            slotHeldNote: (heldAt, m, dep) => 'Ditahan pada <b>' + heldAt + '</b> selama ' + m + ' minit. Hantar deposit ' + dep + ' terus kepada Recover+ untuk pengesahan—pemilik akan tanda bayaran setelah diterima.',
            releaseSlot: 'Lepaskan slot', bookedTitle: 'Tempahan disahkan', addedTitle: 'Ditambah ke jadual',
            manageBtn: 'Urus tempahan ini', makeAnother: 'Buat tempahan lain',
            backOwner: 'Kembali ke Owner', addAnother: 'Tambah lagi',
            copyCode: 'Salin kod', sendOwner: 'Hantar ke Recover+', msgOwner: 'Mesej Recover+',
            status: { held: 'Ditahan', confirmed: 'Disahkan', expired: 'Tamat tempoh', cancelled: 'Dibatalkan', completed: 'Selesai', no_show: 'Tidak hadir' },
            rules: c => [
                'Deposit ' + money(c.deposit) + ' menahan slot anda. Ia dikira dalam jumlah harga.',
                'Slot yang tidak dibayar akan dilepaskan selepas ' + c.hold + ' minit.',
                'Pembatalan percuma sehingga ' + c.cutoffH + ' jam sebelum sesi. Selepas itu, atau jika tidak hadir, deposit tidak dikembalikan.',
                'Ketibaan lewat tetap tamat pada masa yang ditempah.',
                'Outcall memerlukan notis ' + c.outcallNoticeH + ' jam dan caj +' + money(c.outcallFee) + '.'
            ],
            days: ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'],
            months: ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'],
            svcNote: { deep: '90 Minit, termasuk regangan PNF percuma', sports: '60 Minit, untuk pemulihan selepas latihan' },
            kv: { service: 'Servis', when: 'Masa', heldAt: 'Ditahan pada', where: 'Lokasi', price: 'Harga', code: 'Kod', status: 'Status', heldOn: 'Ditahan pada' },
            openMap: 'Buka peta', outcallTag: 'Outcall',
            ownerBannerNotice: 'Sel, Jum & Sab jam 8:00 PM: stesen studio hanya di Jepak. Outcall tersedia di seluruh Bintulu.',
            ownerBannerEve: 'Pada Sel, Jum & Sab: Kidurong, Jepak & Outcall dibuka sebelum 8:00 PM. Jam 8:00 PM hanya Jepak atau Outcall (seluruh Bintulu).',
            tabBook: 'Tempah', tabManage: 'Tempahan saya', secService: 'Servis',
            secWhen: 'Hari dan masa', secDetails: 'Butiran anda', secRules: 'Syarat tempahan',
            findTitle: 'Cari tempahan anda', findBtn: 'Cari',
            closedDay: 'tutup', bookedCount: n => n + ' ditempah', allDay: 'Sepanjang hari',
            nothingBooked: 'Tiada tempahan atau sekatan. Pelanggan boleh menempah mana-mana slot kosong pada hari ini.',
            blockWholeDay: 'Sekat sepanjang hari', wholeDayBlocked: 'Sepanjang hari sudah disekat',
            searchResults: q => 'Hasil carian untuk "' + q + '"',
            noMatch: q => 'Tiada tempahan sepadan dengan "' + q + '".',
            confirmDefaultTitle: 'Sila sahkan', cancelBtn: 'Batal', confirmBtn: 'Sahkan',
            releaseHeldBody: 'Slot ini akan terbuka kepada pelanggan lain serta-merta.',
            releaseHeldTitle: 'Lepaskan slot yang ditahan ini?',
            finalCancelBody: id => 'Batalkan tempahan ' + id + ' dan lepaskan slot ini?',
            finalCancelTitle: 'Pembatalan terakhir', finalCancelBtn: 'Batalkan tempahan',
            fatalTitle: 'Tidak dapat bersambung buat masa ini',
            fatalBody: 'Sistem tempahan tidak dapat mencapai pangkalan data. Semak internet anda, tutup penyekat iklan untuk laman ini, kemudian muat semula. Tiada tempahan dibuat.',
            fatalWa: 'Hubungi Recover+ di WhatsApp',
            errStateChanged: 'Tempahan ini baru sahaja diubah oleh pihak lain. Semak status terbarunya.',
            errMissing: 'Tempahan tersebut sudah tiada.',
            errSlotTaken: 'Masa itu telah diambil oleh tempahan lain.',
            errTimeout: 'Sambungan terlalu lama. Semak isyarat dan cuba lagi.',
            errSave: 'Tidak dapat menyimpan. Cuba lagi.',
            errOffline: 'Anda kelihatan luar talian. Sambung semula dan cuba lagi.',
            errDbReach: 'Tidak dapat mencapai pangkalan data tempahan buat masa ini.',
            errClock: 'Tidak dapat menyimpan. Sila set tarikh dan masa telefon kepada automatik, kemudian cuba lagi.',
            errBadRequest: 'Permintaan tidak dapat diproses. Semak butiran anda dan cuba lagi.',
            errBadCode: 'Kod tersebut tidak sah. Contohnya RP-AB12CD.',
            errNotFound: 'Tiada tempahan ditemui dengan kod tersebut. Semak kod dalam mesej pengesahan WhatsApp anda.',
            errLookup: 'Tidak dapat menyemak tempahan buat masa ini.',
            errTooLate: 'Sudah melepasi had untuk diubah secara dalam talian.',
            errIdleLock: 'Dilog keluar secara automatik selepas 15 minit tidak aktif.',
            errAuthMissing: 'Firebase Auth tidak dimuatkan. Muat semula halaman.',
            errAuthCreds: 'Masukkan e-mel dan kata laluan anda.',
            errAuthInvalid: 'E-mel atau kata laluan salah.',
            errAuthEmail: 'Sila masukkan alamat e-mel yang sah.',
            errAuthRate: 'Terlalu banyak percubaan. Tunggu sebentar dan cuba lagi.',
            errAuthFail: 'Log masuk gagal. Sila cuba lagi.',
            errResetNeedEmail: 'Masukkan e-mel anda di atas dahulu, kemudian tekan Lupa kata laluan.',
            resetSent: email => 'Pautan set semula kata laluan dihantar ke ' + email,
            activeHoldExists: id => 'Anda sudah mempunyai tahanan aktif (' + id + '). Lepaskan dahulu atau tunggu tamat tempoh.',
            holdCooldown: secs => 'Sila tunggu ' + secs + 's sebelum menahan slot lain.',
            depositConfirmedToast: 'Deposit diterima! Tempahan anda kini DISAHKAN.',
            releasedByOwnerToast: 'Slot anda telah dilepaskan oleh Recover+. Ia tersedia untuk ditempah semula.',
            holdExpiredTitle: 'Tahanan tamat tempoh',
            holdExpiredBody: (heldLabel, mins, dep) => 'Ditahan pada <b>' + heldLabel + '</b> selama ' + mins + ' minit. Masa tamat, jadi slot dilepaskan secara automatik. Tiada deposit diambil.',
            pickAgain: 'Pilih masa semula',
            releasedByOwnerTitle: 'Slot dilepaskan oleh pemilik',
            releasedByOwnerBody: id => 'Tempahan anda (' + id + ') telah dilepaskan oleh Recover+. Slot masa kini terbuka semula—sila tempah masa baharu atau mesej kami di WhatsApp.',
            slotReleasedTitle: 'Slot dilepaskan',
            slotReleasedBody: 'Slot kini kosong semula untuk pelanggan lain.',
            bookAnother: 'Tempah masa lain',
            forClientsNote: 'Maklumat untuk pelanggan:',
            manageHeldNote: 'Slot ini sedang ditahan. Hantar deposit kepada Recover+ untuk mengesahkannya, atau lepaskan jika tidak mahu.',
            releaseThisHold: 'Lepaskan tahanan ini',
            cancelPromptBold: 'Lepaskan slot ini?',
            cancelPromptRest: ' Deposit kekal bersama Recover+ sebagai kredit untuk sesi akan datang.',
            cancelConfirmYes: 'Ya, lepaskan slot saya',
            cancelKeep: 'Kekalkan',
            cancelAndRelease: 'Batal dan lepaskan slot',
            manageRescheduleNote: h => 'Perlukan masa lain? Mesej Recover+ di WhatsApp. Pembatalan percuma sehingga ' + h + ' jam sebelum sesi.',
            whyNotFound: 'Tempahan tidak ditemui.',
            whyHeld: 'Slot ini sedang ditahan sementara. Tunggu pemilik mengesahkan deposit anda, atau tunggu masa tahanan tamat.',
            whyFinished: st => 'Tempahan ini sudah ' + st.replace('_', ' ') + '.',
            whyStarted: 'Sesi ini sudah bermula.',
            whyCutoff: h => 'Sesi anda kurang daripada ' + h + ' jam lagi, jadi ia tidak boleh diubah secara dalam talian. Sila mesej juruterapi.',
            tpl: {
                hold: (first, when, svc, whereShort, holdMins, heldAt, dep, pay) => 'Hai ' + first + ', slot *' + when + '* (' + svc + ', ' + whereShort + ') ditahan untuk anda selama *' + holdMins + ' minit* (ditahan ' + heldAt + '). Sila hantar deposit ' + dep + ' terus kepada Recover+—setelah disahkan oleh pemilik, tempahan anda dikunci.' + (pay ? ' ' + pay : '') + ' Terima kasih!',
                confirm: (first, svc, when, whereConfirmed, dep, bal, id, cutoffH, site) => '*DISAHKAN* — ' + first + ', tempahan ' + svc + ' anda telah disahkan.\n- Masa: ' + when + '\n- Lokasi: ' + whereConfirmed + '\nDeposit ' + dep + ' diterima. Baki ' + bal + ' pada hari sesi.\nKod tempahan: *' + id + '*\nPerlu batal? Guna ' + site + '/?code=' + id + ' sehingga ' + cutoffH + ' jam sebelum. Dalam ' + cutoffH + ' jam atau tidak hadir, deposit tidak dikembalikan. Jumpa nanti! — *Recover+*',
                cancel: (first, id, cutoffH, site) => 'Hai ' + first + ', untuk membatalkan, buka ' + site + '/?code=' + id + ', tekan Tempahan saya dan masukkan kod ' + id + '. Slot anda akan dilepaskan terus tanpa perlu mesej. Dibatalkan ' + cutoffH + '+ jam sebelum: deposit disimpan sebagai kredit. Dalam ' + cutoffH + ' jam: deposit tidak dikembalikan. Diharap dapat bertemu lagi!',
                late: (first, when, cutoffH) => 'Hai ' + first + ', maaf, sesi anda (' + when + ') dalam tempoh ' + cutoffH + ' jam, jadi deposit tidak dapat dikembalikan. Sila mesej saya jika ingin berbincang.',
                expired: (first, when, dep, site) => 'Hai ' + first + ', slot yang ditahan untuk ' + when + ' telah dilepaskan kerana deposit ' + dep + ' tidak diterima tepat pada masanya. Slot kini terbuka untuk orang lain. Masih mahu? Tempah semula di ' + site + '/#book (tertakluk kekosongan).',
                released: (first, id, when, site) => 'Hai ' + first + ', tempahan ' + id + ' (' + when + ') anda telah dilepaskan dan slot kini terbuka semula. Jika mahu masa lain, tempah di ' + site + '/#book atau mesej di sini.',
                reminder: (first, svc, when, whereRem, id, cutoffH, site) => 'Peringatan: ' + first + ', ' + svc + ' anda pada ' + when + ' di ' + whereRem + '. Perlu batal? ' + site + '/?code=' + id + ' (percuma sehingga ' + cutoffH + ' jam sebelum).'
            }
        }
    };
    const t = () => I18N[LANG] || I18N.en;

    function applyStaticLang() {
        const tr = t();
        if (tr.pageTitle) document.title = tr.pageTitle;
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const val = tr[el.dataset.i18n];
            if (typeof val === 'string') el.textContent = val;
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const val = tr[el.dataset.i18nPlaceholder];
            if (typeof val === 'string') el.placeholder = val;
        });
        const btn = $('#langToggle');
        if (btn) btn.textContent = LANG === 'ms' ? 'EN' : 'BM';
    }

    function setLang(next) {
        LANG = next === 'ms' ? 'ms' : 'en';
        try { localStorage.setItem('rp_lang', LANG); } catch (e) { }
        applyStaticLang();
        renderSvc();
        renderRules();
        updatePhase();
        renderAll();
        updateSummary();
    }
    on('#langToggle', 'click', () => setLang(LANG === 'ms' ? 'en' : 'ms'));

    /* ---------- in-app confirmation modal (no browser alert/confirm popups) ---------- */
    let confirmResolver = null;
    const confirmQueue = [];

    function showNextConfirm() {
        if (confirmResolver || confirmQueue.length === 0) return;
        const next = confirmQueue.shift();
        const opts = next.opts || {};
        const tr = t();
        const modal = ensureConfirmModal();
        confirmResolver = next.resolve;
        $('#rpConfirmTitle').textContent = opts.title || tr.confirmDefaultTitle;
        $('#rpConfirmBody').textContent = next.message;
        const noBtn = $('#rpConfirmNo');
        const yesBtn = $('#rpConfirmYes');
        noBtn.textContent = opts.cancelText || tr.cancelBtn;
        yesBtn.textContent = opts.confirmText || tr.confirmBtn;
        yesBtn.className = opts.danger ? 'btn danger' : 'btn';
        modal.hidden = false;
        yesBtn.focus();
    }

    function ensureConfirmModal() {
        if ($('#rpConfirmModal')) return $('#rpConfirmModal');
        if (!document.getElementById('rpConfirmStyle')) {
            const style = document.createElement('style');
            style.id = 'rpConfirmStyle';
            style.textContent = `
                .rp-modal-backdrop{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,6,4,.76);backdrop-filter:blur(4px)}
                .rp-modal-backdrop[hidden]{display:none}
                .rp-modal-card{width:100%;max-width:420px;background:#24150d;color:#f6ebd9;border:1.5px solid #d4af37;border-radius:14px;padding:20px;box-shadow:0 18px 48px rgba(0,0,0,.6)}
                .rp-modal-title{margin:0 0 8px;font-size:18px;color:#f3d27a}
                .rp-modal-body{margin:0 0 18px;white-space:pre-line;font-size:14px;line-height:1.55;color:#ead9be}
                .rp-modal-actions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
            `;
            document.head.appendChild(style);
        }
        const wrap = document.createElement('div');
        wrap.id = 'rpConfirmModal';
        wrap.className = 'rp-modal-backdrop';
        wrap.hidden = true;
        wrap.setAttribute('role', 'dialog');
        wrap.setAttribute('aria-modal', 'true');
        wrap.innerHTML =
            '<div class="rp-modal-card">' +
            '<h3 class="rp-modal-title" id="rpConfirmTitle">Please confirm</h3>' +
            '<p class="rp-modal-body" id="rpConfirmBody"></p>' +
            '<div class="rp-modal-actions">' +
            '<button type="button" class="btn ghost" id="rpConfirmNo">Cancel</button>' +
            '<button type="button" class="btn" id="rpConfirmYes">Confirm</button>' +
            '</div></div>';
        document.body.appendChild(wrap);

        const finish = val => {
            wrap.hidden = true;
            const r = confirmResolver;
            confirmResolver = null;
            if (r) r(val);
            showNextConfirm();
        };
        $('#rpConfirmNo').addEventListener('click', () => finish(false));
        $('#rpConfirmYes').addEventListener('click', () => finish(true));
        wrap.addEventListener('click', e => { if (e.target === wrap) finish(false) });
        document.addEventListener('keydown', e => { if (!wrap.hidden && e.key === 'Escape') finish(false) });
        return wrap;
    }

    function askConfirm(message, opts = {}) {
        return new Promise(resolve => {
            confirmQueue.push({ message, opts, resolve });
            showNextConfirm();
        });
    }

    /* ---------- time helpers: everything is Malaysia time (UTC+8) ---------- */
    const MYT = 8 * 3600e3, DAY = 864e5;
    const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const parts = ms => { const d = new Date(ms + MYT); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds(), wd: d.getUTCDay() } };
    const mk = (y, m, d, h, mi) => Date.UTC(y, m, d, h, mi || 0) - MYT;
    const dayStart = ms => { const p = parts(ms); return mk(p.y, p.m, p.d, 0, 0) };
    const fmtTime = ms => { const p = parts(ms); return (p.h % 12 || 12) + ':' + pad(p.mi) + ' ' + (p.h < 12 ? 'AM' : 'PM') };
    const fmtDay = ms => { const p = parts(ms); const dArr = (t().days || DAYS), mArr = (t().months || MONTHS); return dArr[p.wd] + ', ' + p.d + ' ' + mArr[p.m] };
    const fmtStamp = ms => ms ? fmtDay(ms) + ', ' + fmtTime(ms) : '—';
    const fmtClockSec = ms => {
        if (!ms) return '—';
        const p = parts(ms);
        return (p.h % 12 || 12) + ':' + pad(p.mi) + ':' + pad(p.s) + ' ' + (p.h < 12 ? 'AM' : 'PM');
    };
    const fmtHeldExact = ms => ms ? fmtDay(ms) + ' · ' + fmtClockSec(ms) : '—';
    const days14 = () => { const t0 = dayStart(Date.now()); return Array.from({ length: 14 }, (_, i) => t0 + i * DAY) };

    /* ---------- business setup (from the poster) ---------- */
    const SERVICES = {
        deep: { name: 'Deep Tissue', mins: 90, price: 120, note: '90 Minutes, free PNF stretching included' },
        sports: { name: 'Sports Massage', mins: 60, price: 90, note: '60 Minutes, for recovery after training' }
    };
    const S = (h, o) => ({ h, outcallOnly: !!o });
    const SCHEDULE = {
        1: [S(8), S(10), S(14), S(16), S(18), S(20)],              // Mon
        3: [S(8), S(10), S(14), S(16), S(18), S(20)],              // Wed
        4: [S(8), S(10), S(14), S(16), S(18), S(20)],              // Thu
        2: [S(8), S(10), S(14), S(16), S(18), S(20, true)],        // Tue (8 PM outcall only)
        5: [S(8), S(10), S(14), S(16), S(18), S(20, true)],        // Fri (8 PM outcall only)
        6: [S(8), S(10), S(14), S(16), S(18), S(20, true)],        // Sat (8 PM outcall only)
        0: [S(8), S(10), S(18), S(20)]                             // Sun (no 2 PM, no 4 PM)
    };

    const DEF = { buffer: 15, travel: 30, hold: 15, cutoffH: 12, outcallNoticeH: 12, studioNoticeMin: 60, deposit: 30, outcallFee: 15, maxMoves: 1 };
    const MAX_BOOKINGS_PER_DAY = 3;
    let cfg = { ...DEF };

    /* ---------- data (shared db, or an in-memory copy when the db is not available) ---------- */
    const FIREBASE_CFG = {
        apiKey: "AIzaSyAEnYdm4kxRlsRJbFULgyA6jPZ8nSSV638",
        authDomain: "recoverplusbintulu.firebaseapp.com",
        projectId: "recoverplusbintulu",
        storageBucket: "recoverplusbintulu.firebasestorage.app",
        messagingSenderId: "106639802231",
        appId: "1:106639802231:web:fd3ffcc069ca9bb8f2ab72",
        measurementId: "G-F1EYN49H0M"
    };

    const USE_LOCAL_MOCK = false;

    function initFirestoreDB() {
        if (!window.firebase || !FIREBASE_CFG.apiKey) return null;
        const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FIREBASE_CFG);
        return app.firestore();
    }

    function memDB() {
        const KEY = 'recoverplus_db_v1';
        let data = {}; const subs = {};
        try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (e) { data = {} }
        const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)) } catch (e) { } };
        const col = n => data[n] || (data[n] = {}), fire = n => { save(); (subs[n] || []).forEach(f => f()) };
        const snapOf = n => ({ docs: Object.entries(col(n)).map(([id, v]) => ({ id, exists: true, data: () => v })) });
        return {
            collection(n) {
                return {
                    doc(id) {
                        return {
                            async set(v, o) { col(n)[id] = (o && o.merge) ? { ...col(n)[id], ...v } : { ...v }; fire(n) },
                            async update(v) { col(n)[id] = { ...col(n)[id], ...v }; fire(n) },
                            async delete() { delete col(n)[id]; fire(n) },
                            async get() { const v = col(n)[id]; return { id, exists: !!v, data: () => v } },
                            onSnapshot(f) { const g = () => f({ id, exists: !!col(n)[id], data: () => col(n)[id] }); (subs[n] = subs[n] || []).push(g); setTimeout(g, 0); return () => { } }
                        }
                    },
                    async get() { return snapOf(n) },
                    onSnapshot(f) { const g = () => f(snapOf(n)); (subs[n] = subs[n] || []).push(g); setTimeout(g, 0); return () => { } }
                }
            }
        };
    }
    let db = null, usingMem = false;
    let bookings = [], blocks = [], busySlots = [];
    const byId = id => bookings.find(b => b.id === id);
    const effStatus = b => { const x = ST_OK.includes(b.status) ? b.status : 'cancelled'; return (x === 'held' && nz(b.holdUntil) <= Date.now()) ? 'expired' : x };
    const isActive = b => b.status === 'confirmed' || (b.status === 'held' && nz(b.holdUntil) > Date.now());
    const sanitizeCfg = o => { const c = { ...DEF }; Object.keys(DEF).forEach(k => { const v = Number(o && o[k]); if (o && o[k] != null && Number.isFinite(v)) c[k] = v }); return c };
    const toList = s => s.docs.map(d => ({ ...d.data(), id: d.id }));

    /* ---------- slot maths: no travel gaps, buffer only ---------- */
    function rangeFor(start, svcKey, outcall) {
        const s = SERVICES[svcKey];
        return {
            end: Math.floor(start + s.mins * 60000),
            blockStart: Math.floor(start),
            blockEnd: Math.floor(start + (s.mins + cfg.buffer) * 60000)
        };
    }
    function slotsForDay(dayMs, svcKey, outcall, excludeId) {
        const p = parts(dayMs), out = [], now = Date.now();
        const pool = (MODE === 'owner') ? bookings : busySlots;
        const dayEnd = dayMs + DAY;
        const dayCount = pool.filter(b =>
            b.id !== excludeId &&
            isActive(b) &&
            b.start >= dayMs &&
            b.start < dayEnd
        ).length;
        const dayFull = MODE !== 'owner' && dayCount >= MAX_BOOKINGS_PER_DAY;
        const tr = t();

        for (const sItem of SCHEDULE[p.wd]) {
            const isOutcall = outcall || sItem.outcallOnly;
            const start = mk(p.y, p.m, p.d, sItem.h, 0), r = rangeFor(start, svcKey, isOutcall);
            let reason = null;
            const notice = isOutcall ? cfg.outcallNoticeH * 3600e3 : cfg.studioNoticeMin * 60e3;
            if (start < now) reason = tr.passed;
            else if (dayFull) reason = tr.dayFull;
            else if (start < now + notice) {
                reason = sItem.outcallOnly
                    ? tr.outcallPastCutoff(cfg.outcallNoticeH)
                    : isOutcall
                        ? tr.pastCutoff(cfg.outcallNoticeH)
                        : tr.bookAhead(cfg.studioNoticeMin);
            }
            if (!reason && blocks.some(x => r.blockStart < x.end && x.start < r.blockEnd)) reason = tr.closed;
            if (!reason) {
                const bk = pool.find(b => {
                    if (b.id === excludeId || !isActive(b)) return false;
                    const bs = Number.isFinite(b.blockStart) ? b.blockStart : b.start;
                    const be = Number.isFinite(b.blockEnd) ? b.blockEnd : b.end + cfg.buffer * 60000;
                    return r.blockStart < be && bs < r.blockEnd;
                });
                if (bk) reason = bk.status === 'held' ? tr.onHold : tr.booked;
            }
            out.push({ start, end: r.end, ok: !reason, reason, outcallOnly: sItem.outcallOnly });
        }
        return out;
    }
    function isWholeDayBlocked(dayMs) {
        return blocks.some(x => x.start <= dayMs && x.end >= dayMs + DAY);
    }
    /* ---------- slot picker (used by Book and the owner's manual booking) ---------- */
    function makePicker(root, onChange) {
        const st = { dayMs: dayStart(Date.now()), sel: null, lost: false, lostReason: '', ctx: { svc: 'deep', outcall: false, exclude: null } };
        root.innerHTML = '<div class="days"></div><div class="slots" style="margin-top:10px"></div><p class="lost" hidden></p>';
        const daysEl = root.children[0], slotsEl = root.children[1], lostEl = root.children[2];
        function render() {
            const prevScroll = daysEl.scrollLeft;
            const list = days14();
            if (!list.includes(st.dayMs)) st.dayMs = list[0];
            applyStationRules(st.dayMs, st.sel);
            const tr = t();
            const dArr = tr.days || DAYS;
            daysEl.innerHTML = list.map((d, i) => {
                const p = parts(d);
                const blockedAllDay = isWholeDayBlocked(d);
                const free = blockedAllDay ? 0 : slotsForDay(d, st.ctx.svc, st.ctx.outcall, st.ctx.exclude).filter(s => s.ok).length;
                const statusLabel = blockedAllDay ? tr.closed : (free ? free + ' ' + tr.free : tr.full);
                return '<button class="day" data-d="' + d + '" aria-pressed="' + (d === st.dayMs) + '" data-closed="' + (blockedAllDay ? '1' : '0') + '"><span>' + (i === 0 ? tr.today : dArr[p.wd]) + '</span><b>' + p.d + '</b><i>' + esc(statusLabel) + '</i></button>';
            }).join('');
            daysEl.scrollLeft = prevScroll;

            const slots = slotsForDay(st.dayMs, st.ctx.svc, st.ctx.outcall, st.ctx.exclude);
            if (st.sel != null) {
                const curSlot = slots.find(s => s.start === st.sel);
                if (!curSlot || !curSlot.ok) {
                    st.lostReason = tr.slotLost;
                    st.sel = null;
                    st.lost = true;
                    onChange(null);
                }
            }
            slotsEl.innerHTML = slots.length ? slots.map(s =>
                '<button class="slot" data-start="' + s.start + '" data-outcall-only="' + (s.outcallOnly ? '1' : '0') + '" aria-pressed="' + (s.start === st.sel) + '"' + (s.ok ? '' : ' disabled') + '><b>' + fmtTime(s.start) + '</b><span>' +
                (s.ok ? tr.until(fmtTime(s.end)) : esc(s.reason)) + '</span></button>').join('')
                : '<p class="note">' + esc(tr.noSessions) + '</p>';
            lostEl.hidden = !st.lost;
            lostEl.textContent = st.lostReason || tr.slotLost;
        }
        daysEl.addEventListener('click', e => {
            const b = e.target.closest('.day');
            if (!b) return;
            st.dayMs = +b.dataset.d;
            st.sel = null;
            st.lost = false;
            st.lostReason = '';

            if (st.autoOutcall) {
                st.autoOutcall = false;
                form.outcall = false;
                st.ctx.outcall = false;
                const outcallEl = $('#outcall');
                if (outcallEl) outcallEl.checked = false;
            }
            applyStationRules(st.dayMs, null);

            onChange(null);
            render();
            requestAnimationFrame(() => {
                daysEl.querySelector('.day[data-d="' + st.dayMs + '"]')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            });
        });
        const oc = $('#outcall');
        if (oc && !oc.dataset.autoBound) {
            oc.dataset.autoBound = '1';
            oc.addEventListener('change', () => {
                st.autoOutcall = false;
                form.outcall = !!oc.checked;
                st.ctx.outcall = form.outcall;
                pickerBook.setCtx(ctxBook());
                updateSummary();
            });
        }

        slotsEl.addEventListener('click', e => {
            const b = e.target.closest('.slot');
            if (!b || b.disabled) return;
            st.sel = +b.dataset.start;
            st.lost = false;
            st.lostReason = '';
            applyStationRules(st.dayMs, st.sel);
            onChange(st.sel);
            render();
        });
        return {
            render, get sel() { return st.sel },
            clear() {
                st.sel = null;
                st.lost = false;
                st.lostReason = '';
                render();
            },
            setCtx(c) {
                const ch = c.svc !== st.ctx.svc || c.outcall !== st.ctx.outcall;
                st.ctx = c;
                if (ch) {
                    st.sel = null;
                    st.lost = false;
                    st.lostReason = '';
                    onChange(null);
                }
                render();
            }
        };
    }

    /* ---------- messages ---------- */
    const OWNER_WA = '60198179274';
    const LOCATIONS = {
        abf: { name: 'Kidurong', mapUrl: 'https://maps.app.goo.gl/o82Ceozg6psSmMtG7' },
        loc2: { name: 'Jepak', mapUrl: 'https://maps.app.goo.gl/4praga7gsE4qwTnm9' }
    };
    const getLoc = b => LOCATIONS[b?.station] || LOCATIONS.abf;
    const JEPAK_EVENING_DAYS = [2, 5, 6]; // Tue, Fri, Sat
    function isJepakOnlySlot(dayMs, slotMs) {
        if (slotMs == null) return false;
        const p = parts(slotMs);
        return JEPAK_EVENING_DAYS.includes(p.wd) && p.h >= 20;
    }

    function applyStationRules(dayMs, slotMs) {
        const jepakOnly = isJepakOnlySlot(dayMs, slotMs);
        const abfRadio = document.querySelector('#stationWrap input[name="stationSel"][value="abf"]');
        const abfLabel = abfRadio ? abfRadio.closest('label') : null;
        const noticeEl = $('#stationNotice');
        const tr = t();

        if (jepakOnly) {
            form.station = 'loc2';
            if (abfRadio) abfRadio.disabled = true;
            if (abfLabel) {
                abfLabel.style.opacity = '0.45';
                abfLabel.style.pointerEvents = 'none';
            }
            if (noticeEl) {
                noticeEl.hidden = false;
                noticeEl.textContent = tr.ownerBannerNotice;
            }
        } else {
            if (abfRadio) abfRadio.disabled = !!form.outcall;
            if (abfLabel) {
                abfLabel.style.opacity = '';
                abfLabel.style.pointerEvents = '';
            }
            if (noticeEl) {
                const isEveDay = dayMs != null && JEPAK_EVENING_DAYS.includes(parts(dayMs).wd);
                noticeEl.hidden = !isEveDay;
                noticeEl.textContent = isEveDay ? tr.ownerBannerEve : '';
            }
        }
        syncStationRadio();
    }
    const waNum = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '60' + d.slice(1); return d };
    const phoneOk = p => { const raw = String(p || '').trim(), d = waNum(p); if (/^(\+|00)/.test(raw)) return d.length >= 8 && d.length <= 15; return d.startsWith('60') && d.length >= 11 && d.length <= 12 };
    const money = n => 'RM' + nz(n);
    function tpl(kind, b) {
        const loc = getLoc(b);
        const first = String(b?.name || 'there').trim().split(/\s+/)[0] || 'there';
        const when = fmtDay(b?.start) + ' ' + fmtTime(b?.start);
        const heldAt = fmtStamp(b?.createdAt);
        const total = Number(b?.total ?? 0);
        const dep = Number(b?.deposit ?? cfg.deposit);
        const bal = Math.max(0, total - dep);
        const whereConfirmed = b?.outcall
            ? 'Outcall: ' + (b.address || '')
            : loc.name + '\n- Map: ' + loc.mapUrl;
        const whereShort = b?.outcall ? 'Outcall: ' + (b.address || '') : loc.name;
        const whereRem = b?.outcall ? (LANG === 'ms' ? 'lokasi anda' : 'your place') : loc.name + ' (' + loc.mapUrl + ')';
        const holdMins = (b?.holdUntil && b?.createdAt) ? Math.max(1, Math.round((b.holdUntil - b.createdAt) / 60000)) : cfg.hold;
        const tp = t().tpl;
        if (kind === 'hold') return tp.hold(first, when, b.serviceName, whereShort, holdMins, heldAt, money(dep), PAY_INFO);
        if (kind === 'confirm') return tp.confirm(first, b.serviceName, when, whereConfirmed, money(dep), money(bal), b.id, cfg.cutoffH, SITE);
        if (kind === 'cancel') return tp.cancel(first, b.id, cfg.cutoffH, SITE);
        if (kind === 'late') return tp.late(first, when, cfg.cutoffH);
        if (kind === 'expired') return tp.expired(first, when, money(dep), SITE);
        if (kind === 'released') return tp.released(first, b.id, when, SITE);
        return tp.reminder(first, b.serviceName, when, whereRem, b.id, cfg.cutoffH, SITE);
    }
    const TPL_LABELS = [['hold', 'Hold'], ['confirm', 'Confirmed'], ['cancel', 'Cancel'], ['late', 'Too late'], ['expired', 'Expired'], ['released', 'Released'], ['reminder', 'Reminder']];

    let toastT = null;
    function toast(msg) { const el = $('#toast'); if (!el) return; el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 4200) }
    async function copyText(text, srcEl) {
        try { await navigator.clipboard.writeText(text); toast(t().copied) }
        catch (e) { if (srcEl) { const r = document.createRange(); r.selectNodeContents(srcEl); const s = getSelection(); s.removeAllRanges(); s.addRange(r) } toast(t().copyFallback) }
    }

    window.copyCode = async id => {
        try {
            await navigator.clipboard.writeText(id);
            toast(t().copyCode + ': ' + id);
        } catch (e) {
            toast(t().copyCode + ': ' + id);
        }
    };

    document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('[data-copy]'); if (c) window.copyCode(c.dataset.copy) });

    const waNotifyOwnerUrl = b => {
        const where = b.outcall ? '(Outcall) ' + (b.address || '(no address entered)') : getLoc(b).name;
        const phone = waNum(OWNER_WA);
        return 'https://api.whatsapp.com/send?phone=' + phone + '&text=' + encodeURIComponent(
            'Hi Recover+! I just held a slot:\nCode: ' + (b.id || '') + '\nName: ' + (b.name || '') +
            '\nService: ' + (b.serviceName || '') + '\nTime: ' + fmtDay(b.start) + ' ' + fmtTime(b.start) +
            '\nHeld at: ' + fmtHeldExact(b.createdAt || Date.now()) + '\nLocation: ' + where +
            '\nTotal: ' + money(b.total ?? 0) + ' (Deposit: ' + money(b.deposit ?? cfg.deposit) + ')'
        );
    };

    const waContactOwnerUrl = b => {
        const where = b.outcall ? '(Outcall) ' + (b.address || '(no address entered)') : getLoc(b).name;
        const phone = waNum(OWNER_WA);
        return 'https://api.whatsapp.com/send?phone=' + phone + '&text=' + encodeURIComponent(
            'Hi Recover+, regarding my booking ' + (b.id || '') + ' (' + (b.serviceName || '') + ', ' + fmtDay(b.start) + ' ' + fmtTime(b.start) + ', ' + where + ').'
        );
    };

    function bookingShareRow(b) {
        if (!b || !b.id) return '';
        const tr = t();
        return (
            '<div class="row">' +
            '<button type="button" class="btn copy-code sm" data-copy="' + esc(b.id) + '">' + esc(tr.copyCode) + '</button>' +
            '<a class="btn sm" target="_blank" rel="noopener" href="' + waNotifyOwnerUrl(b) + '">' + esc(tr.sendOwner) + '</a>' +
            '</div>'
        );
    }

    const col = n => db.collection(n);
    async function runBookingTx(fn) {
        if (usingMem) {
            const ops = [];
            const tx = {
                get: async ref => {
                    const snap = await ref.get();
                    return { exists: snap.exists, data: () => snap.data() };
                },
                set: (ref, data) => { ops.push(() => ref.set(data)); return tx; },
                update: (ref, data) => { ops.push(() => ref.update(data)); return tx; },
                delete: ref => { ops.push(() => ref.delete()); return tx; }
            };
            const out = await fn(tx);
            for (const op of ops) await op();
            return out;
        }
        return db.runTransaction(async tx => fn(tx));
    }

    function makeBatch() {
        if (db && typeof db.batch === 'function' && navigator.onLine) {
            return db.batch();
        }
        const ops = [];
        return {
            set(ref, data, opts) { ops.push({ type: 'set', ref, data, opts }); },
            update(ref, data) { ops.push({ type: 'update', ref, data }); },
            delete(ref) { ops.push({ type: 'delete', ref }); },
            async commit() {
                for (const op of ops) {
                    if (op.type === 'update') {
                        const snap = await op.ref.get();
                        if (!snap.exists) throw new Error('Missing doc for batch update: ' + op.ref.id);
                    }
                }
                for (const op of ops) {
                    if (op.type === 'set') await op.ref.set(op.data, op.opts);
                    if (op.type === 'update') await op.ref.update(op.data);
                    if (op.type === 'delete') await op.ref.delete();
                }
            }
        };
    }

    async function safe(fn, msg) {
        try { await fn() }
        catch (e) {
            const tr = t();
            const m = e && e.message;
            toast(m === 'STATE_CHANGED' ? tr.errStateChanged
                : m === 'MISSING' ? tr.errMissing
                    : m === 'SLOT_TAKEN' ? tr.errSlotTaken
                        : m === 'TIMEOUT' ? tr.errTimeout
                            : (msg || tr.errSave));
            console.error(e);
        }
    }

    function withTimeout(promise, ms = 12000, label = 'TIMEOUT') {
        let timerId;
        const timeout = new Promise((_, reject) => {
            timerId = setTimeout(() => reject(new Error(label)), ms);
        });
        return Promise.race([promise, timeout]).finally(() => clearTimeout(timerId));
    }

    /* ---------- navigation ---------- */
    let view = 'book', ownerMode = false;
    function show(v) {
        if (!VIEWS.includes(v)) v = HOME;
        view = v;
        if (MODE === 'owner') ownerMode = (v === 'book');
        $$('nav.tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === v)));
        ['book', 'manage', 'owner'].forEach(n => { const el = $('#v-' + n); if (el) el.hidden = n !== v });
        const ob = $('#ownerBanner'); if (ob) ob.hidden = !(v === 'book' && ownerMode);
        if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
        renderAll();
    }
    $$('nav.tabs button').forEach(b => b.addEventListener('click', () => { if (MODE === 'owner' && b.dataset.v === 'book') resetBook(); show(b.dataset.v) }));
    addEventListener('hashchange', () => {
        const v = location.hash.slice(1);
        if (VIEWS.includes(v) && v !== view) show(v);
    });

    /* ---------- owner Firebase Auth & listeners ---------- */
    let unsubBookings = null, unsubBlocks = null, unsubSettings = null, unsubBusy = null;
    const watchers = new Map();
    const unwatch = id => { const u = watchers.get(id); if (u) { u(); watchers.delete(id) } };
    let ownerSignedIn = false;

    function stopOwnerListeners() {
        if (unsubBookings) { unsubBookings(); unsubBookings = null }
        if (unsubBlocks) { unsubBlocks(); unsubBlocks = null }
        if (unsubSettings) { unsubSettings(); unsubSettings = null }
        if (unsubBusy) { unsubBusy(); unsubBusy = null }
    }

    function attachFirestoreListeners() {
        stopOwnerListeners();
        if (MODE === 'owner') {
            unsubBookings = col('bookings').onSnapshot(
                s => {
                    bookings = toList(s);
                    if (own.msgId && !bookings.some(b => b.id === own.msgId)) own.msgId = null;
                    afterData();
                },
                e => { console.error('bookings listener error:', e); toast(t().errDbReach); }
            );
        }
        unsubBusy = col('busy_slots').onSnapshot(
            s => { busySlots = toList(s); afterData(); },
            e => { console.error('busy_slots listener error:', e); if (MODE !== 'owner') toast(t().errDbReach); }
        );
        unsubBlocks = col('blocks').onSnapshot(
            s => { blocks = toList(s); afterData(); },
            e => { console.error('blocks listener error:', e); }
        );
        unsubSettings = col('settings').doc('main').onSnapshot(
            s => { cfg = sanitizeCfg(s.exists ? s.data() : {}); fillRules(); renderSvc(); renderRules(); afterData(); },
            e => { console.error('settings listener error:', e); }
        );
    }

    function watchMyBooking(id) {
        if (!id || MODE === 'owner' || !idOk(id) || watchers.has(id)) return;
        watchers.set(id, col('bookings').doc(id).onSnapshot(s => {
            if (!s.exists) {
                bookings = bookings.filter(b => b.id !== id);
                if (cur.id === id) { cur.id = null; try { localStorage.removeItem('rp_code') } catch (e) { } updatePhase(); }
                if (view === 'manage' && man.id === id) renderManage();
                renderAll();
                return;
            }
            const data = { ...s.data(), id: s.id };
            const prev = byId(id);
            bookings = bookings.filter(b => b.id !== id).concat([data]);
            if (prev && prev.status === 'held' && data.status === 'confirmed') {
                toast(t().depositConfirmedToast);
            }
            if (prev && isActive(prev) && data.status === 'cancelled' && data.cancelledBy === 'owner') {
                toast(t().releasedByOwnerToast);
            }
            if (cur.id === id) updatePhase();
            if (view === 'manage' && man.id === id) renderManage();
            renderAll();
        }, e => console.error('my booking listener error:', e)));
    }

    function initGate(onAuthReady) {
        const g = $('#ownerGate');
        if (MODE !== 'owner' || !g) { onAuthReady(true); return }

        const emailIn = $('#ownerEmailIn');
        const passIn = $('#ownerPassIn');
        const btn = $('#ownerUnlockBtn');
        const errEl = $('#ownerAuthErr');
        const toggleBtn = $('#togglePassBtn');
        const forgotBtn = $('#ownerForgotBtn');
        const auth = window.firebase && firebase.auth ? firebase.auth() : null;

        const setErr = msg => {
            if (!errEl) return;
            errEl.textContent = msg || '';
            errEl.hidden = !msg;
        };

        if (!auth) {
            g.hidden = false;
            setErr(t().errAuthMissing);
            return;
        }

        const IDLE_LOCK_MS = 15 * 60 * 1000;
        let idleTimer = null;
        const resetIdleLock = () => {
            clearTimeout(idleTimer);
            if (!auth.currentUser) return;
            idleTimer = setTimeout(() => {
                auth.signOut().catch(() => { });
                toast(t().errIdleLock);
            }, IDLE_LOCK_MS);
        };
        auth.setPersistence(firebase.auth.Auth.Persistence.SESSION).catch(() => { });
        ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(ev =>
            document.addEventListener(ev, resetIdleLock, { passive: true })
        );

        if (toggleBtn && passIn) {
            toggleBtn.addEventListener('click', () => {
                const showPass = passIn.type === 'password';
                passIn.type = showPass ? 'text' : 'password';
                toggleBtn.textContent = showPass ? 'Hide' : 'Show';
                toggleBtn.setAttribute('aria-label', showPass ? 'Hide password' : 'Show password');
            });
        }

        const friendlyErr = code => {
            const tr = t();
            if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found')
                return tr.errAuthInvalid;
            if (code === 'auth/invalid-email') return tr.errAuthEmail;
            if (code === 'auth/too-many-requests') return tr.errAuthRate;
            return tr.errAuthFail;
        };

        if (btn) btn.addEventListener('click', async () => {
            const email = emailIn ? emailIn.value.trim() : '';
            const pass = passIn ? passIn.value : '';
            setErr('');
            if (!email || !pass) { setErr(t().errAuthCreds); return }
            btn.disabled = true; btn.textContent = '...';
            try {
                await auth.signInWithEmailAndPassword(email, pass);
            } catch (e) {
                console.error('auth sign-in error:', e);
                setErr(friendlyErr(e.code));
                if (passIn) passIn.focus();
            } finally {
                btn.disabled = false; btn.textContent = 'Sign in';
            }
        });

        if (forgotBtn) forgotBtn.addEventListener('click', async () => {
            const email = emailIn ? emailIn.value.trim() : '';
            setErr('');
            if (!email) { setErr(t().errResetNeedEmail); emailIn?.focus(); return }
            try {
                await auth.sendPasswordResetEmail(email);
                toast(t().resetSent(email));
            } catch (e) {
                setErr(friendlyErr(e.code));
            }
        });

        if (passIn) passIn.addEventListener('keydown', e => { if (e.key === 'Enter') btn?.click() });
        if (emailIn) emailIn.addEventListener('keydown', e => { if (e.key === 'Enter') passIn?.focus() });
        on('#ownerLockBtn', 'click', async () => {
            try { await auth.signOut() } catch (e) { console.error(e) }
        });

        auth.onAuthStateChanged(user => {
            ownerSignedIn = !!user;
            if (user) {
                clearTimeout(idleTimer);
                resetIdleLock();
                setErr('');
                g.hidden = true;
                if (passIn) { passIn.value = ''; passIn.type = 'password'; if (toggleBtn) toggleBtn.textContent = 'Show' }
                attachFirestoreListeners();
                onAuthReady(true);
            } else {
                clearTimeout(idleTimer);
                stopOwnerListeners();
                bookings = []; blocks = []; busySlots = [];
                renderOwnerDays(); renderOwnerList();
                g.hidden = false;
                if (emailIn) emailIn.focus();
                onAuthReady(false);
            }
        });
    }

    /* ---------- BOOK ---------- */
    const form = { svc: 'deep', outcall: false, station: 'abf' };
    const cur = { id: null };
    let pickerBook;

    const HOLD_COOLDOWN_MS = 2 * 60 * 1000;
    function canHoldNow() {
        if (ownerMode) return { ok: true };
        const activeLocal = cur.id && byId(cur.id);
        if (activeLocal && isActive(activeLocal) && activeLocal.status === 'held') {
            return { ok: false, msg: t().activeHoldExists(activeLocal.id) };
        }
        try {
            const last = Number(localStorage.getItem('rp_last_hold') || 0);
            if (last && Date.now() - last < HOLD_COOLDOWN_MS) {
                const secs = Math.ceil((HOLD_COOLDOWN_MS - (Date.now() - last)) / 1000);
                return { ok: false, msg: t().holdCooldown(secs) };
            }
        } catch (e) { }
        return { ok: true };
    }

    function syncStationRadio() {
        const key = LOCATIONS[form.station] ? form.station : 'abf';
        form.station = key;
        const radio = document.querySelector('#stationWrap input[name="stationSel"][value="' + key + '"]');
        if (radio) radio.checked = true;
    }

    function renderSvc() {
        const el = $('#svcCards'); if (!el) return;
        const notes = t().svcNote || {};
        el.innerHTML = Object.entries(SERVICES).map(([k, s]) =>
            '<button data-svc="' + k + '" aria-pressed="' + (form.svc === k) + '"><b>' + s.name + '</b><span class="note">' + esc(notes[k] || s.note) + '</span><span class="price">' + money(s.price) + '</span></button>').join('');
        document.querySelectorAll('.fee').forEach(e => e.textContent = cfg.outcallFee);
    }
    function renderRules() {
        const el = $('#ruleList'); if (!el) return;
        el.innerHTML = t().rules(cfg).map(txt => '<li>' + esc(txt) + '</li>').join('');
    }

    function updateSummary() {
        const sel = pickerBook && pickerBook.sel, s = SERVICES[form.svc];
        const total = s.price + (form.outcall ? cfg.outcallFee : 0);
        const addrWrap = $('#addrWrap'); if (addrWrap) addrWrap.hidden = !form.outcall;

        const stationWrap = $('#stationWrap');
        const selSlot = pickerBook ? pickerBook.sel : null;
        const jepakOnly = isJepakOnlySlot(selSlot != null ? dayStart(selSlot) : null, selSlot);
        if (stationWrap) {
            stationWrap.hidden = form.outcall;
            stationWrap.querySelectorAll('input[name="stationSel"]').forEach(r => {
                r.disabled = form.outcall || (jepakOnly && r.value === 'abf');
            });
        }

        const loc = getLoc(form);
        const preview = $('#stationPreview');
        if (preview) {
            preview.hidden = form.outcall;
            preview.textContent = form.outcall ? '' : (LANG === 'ms' ? 'Stesen: ' : 'Station: ') + loc.name;
        }

        const tr = t();
        const sumEl = $('#summary'), btn = $('#holdBtn');
        if (!sumEl || !btn) return;
        if (sel == null) {
            sumEl.textContent = form.outcall ? tr.pickTime : tr.pickTimeStation(loc.name);
            btn.disabled = true;
            return;
        }
        const locPart = form.outcall ? ' · ' + tr.outcallTag : ' · ' + loc.name;
        sumEl.textContent = s.name + ' · ' + fmtDay(sel) + ', ' + fmtTime(sel) + locPart + ' · ' + money(total) + (ownerMode ? '' : ' · ' + money(cfg.deposit) + (LANG === 'ms' ? ' deposit' : ' deposit'));
        btn.disabled = false;
        btn.textContent = ownerMode ? tr.addBtn : tr.holdBtn(cfg.hold);
    }
    function ctxBook() { return { svc: form.svc, outcall: form.outcall, exclude: null } }
    on('#svcCards', 'click', e => { const b = e.target.closest('button'); if (!b) return; form.svc = b.dataset.svc; renderSvc(); pickerBook.setCtx(ctxBook()); updateSummary() });
    on('#outcall', 'change', e => { form.outcall = e.target.checked; pickerBook.setCtx(ctxBook()); updateSummary() });
    on('#stationWrap', 'change', e => {
        const r = e.target.closest('input[type="radio"][name="stationSel"]');
        if (!r) return;
        form.station = LOCATIONS[r.value] ? r.value : 'abf';
        updateSummary();
    });

    async function refreshBookings() { const s = await col('bookings').get(); bookings = toList(s) }
    const CH = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const newCode = () => { const a = new Uint32Array(6); crypto.getRandomValues(a); return 'RP-' + Array.from(a, n => CH[n % CH.length]).join('') };
    const slotLockId = startMs => 'slot_' + Math.floor(startMs);
    const lockOf = b => ({ since: b.createdAt, start: b.start, end: b.end, blockStart: b.blockStart, blockEnd: b.blockEnd, status: b.status, holdUntil: nz(b.holdUntil) });
    const lockOwned = (lock, b, id) => !!lock && (lock.since === b.createdAt || lock.bookingId === id);
    async function transition(id, updates, o) {
        o = o || {};
        await withTimeout(runBookingTx(async tx => {
            const bref = col('bookings').doc(id), bs = await tx.get(bref);
            if (!bs.exists) throw new Error('MISSING');
            const b = bs.data();
            if (o.allowFrom && !o.allowFrom.includes(b.status)) throw new Error('STATE_CHANGED');
            if (o.onlyIfExpired && !(b.status === 'held' && nz(b.holdUntil) > 0 && nz(b.holdUntil) <= Date.now())) throw new Error('STATE_CHANGED');
            const lref = col('busy_slots').doc(slotLockId(b.start)), ls = await tx.get(lref);
            const lock = ls.exists ? ls.data() : null, mine = lockOwned(lock, b, id);
            if (updates === null) { tx.delete(bref); if (mine) tx.delete(lref); return }
            if (o.keep) {
                if (lock && !mine && isBusyDocActive(lock)) throw new Error('SLOT_TAKEN');
                tx.update(bref, updates);
                tx.set(lref, lockOf({ ...b, ...updates }));
                return;
            }
            tx.update(bref, updates);
            if (mine) tx.delete(lref);
        }), 12000, 'TIMEOUT');
    }
    const isBusyDocActive = d => !!d && (
        d.status === 'confirmed' ||
        (d.status === 'held' && Number(d.holdUntil || 0) > Date.now())
    );

    let holding = false;
    on('#holdBtn', 'click', async () => {
        const hpEl = $('#hpWebsite');
        if (hpEl && hpEl.value.trim()) {
            console.warn('Honeypot triggered on hold submit');
            toast(t().errBadRequest);
            return;
        }
        if (holding) return;
        const sel = pickerBook.sel; if (sel == null) return;
        const tr = t();
        const name = ($('#fName').value || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().slice(0, 80);
        const phone = ($('#fPhone').value || '').trim().slice(0, 20);
        const addr = ($('#fAddr').value || '').trim().slice(0, 200);
        const notes = ($('#fNotes').value || '').trim().slice(0, 300);
        if (!name) { toast(tr.enterName); $('#fName').focus(); return }
        if ((!ownerMode || phone) && !phoneOk(phone)) { toast(tr.enterPhone); $('#fPhone').focus(); return }
        if (form.outcall && !addr) { toast(tr.enterAddr); $('#fAddr').focus(); return }
        const spamCheck = canHoldNow();
        if (!spamCheck.ok) { toast(spamCheck.msg); return }

        const s = SERVICES[form.svc];
        const totalPreview = s.price + (form.outcall ? cfg.outcallFee : 0);
        const wherePreview = form.outcall ? 'Outcall: ' + addr : getLoc(form).name;
        const okHold = await askConfirm(
            s.name + '\n' +
            fmtDay(sel) + ', ' + fmtTime(sel) + '\n' +
            wherePreview + '\n' +
            'Total: ' + money(totalPreview),
            {
                title: ownerMode ? tr.ownerAddTitle : tr.holdTitle(cfg.hold),
                confirmText: ownerMode ? tr.ownerAddConfirm : tr.holdConfirm
            }
        );
        if (!okHold) return;

        holding = true; $('#holdBtn').disabled = true;
        try {
            if (!usingMem && !navigator.onLine) {
                toast(tr.errOffline);
                return;
            }

            if (MODE === 'owner') {
                await withTimeout(refreshBookings(), 10000, 'TIMEOUT');
            } else {
                const snap = await withTimeout(col('busy_slots').get(), 10000, 'TIMEOUT');
                busySlots = toList(snap);
            }

            const fresh = slotsForDay(dayStart(sel), form.svc, form.outcall, null).find(x => x.start === sel);
            if (!fresh || !fresh.ok) { toast(tr.slotLost); pickerBook.render(); updateSummary(); return }

            const r = rangeFor(sel, form.svc, form.outcall), now = Math.floor(Date.now());
            const holdMins = Math.min(60, Math.max(1, Number(cfg.hold) || 15));
            const holdUntil = ownerMode ? 0 : Math.floor(now + holdMins * 60000);
            const doc = {
                service: form.svc,
                serviceName: s.name,
                outcall: !!form.outcall,
                station: form.outcall ? '' : (form.station || 'abf'),
                address: form.outcall ? addr : '',
                name,
                phone: phone,
                notes,
                start: Math.floor(sel),
                end: r.end,
                blockStart: r.blockStart,
                blockEnd: r.blockEnd,
                total: totalPreview,
                deposit: cfg.deposit,
                status: ownerMode ? 'confirmed' : 'held',
                holdUntil,
                depositPaidAt: 0,
                moves: 0,
                source: ownerMode ? 'owner' : 'web',
                createdAt: now
            };

            const lockRef = col('busy_slots').doc(slotLockId(Math.floor(sel)));
            const lockDoc = lockOf(doc);
            let id = null;
            for (let i = 0; i < 4 && !id; i++) {
                const tryId = newCode();
                try {
                    await withTimeout(runBookingTx(async tx => {
                        const bref = col('bookings').doc(tryId);
                        const bsnap = await tx.get(bref), lsnap = await tx.get(lockRef);
                        if (bsnap.exists) throw new Error('ID_TAKEN');
                        if (lsnap.exists && isBusyDocActive(lsnap.data())) throw new Error('SLOT_TAKEN');
                        tx.set(lockRef, lockDoc);
                        tx.set(bref, doc);
                    }), 12000, 'TIMEOUT');
                    id = tryId;
                } catch (err) { if (!(err && err.message === 'ID_TAKEN')) throw err }
            }
            if (!id) throw new Error('NO_ID');

            if (!ownerMode) {
                try { localStorage.setItem('rp_last_hold', String(now)) } catch (e) { }
            }
            bookings = bookings.filter(b => b.id !== id).concat([{ ...doc, id }]);
            cur.id = id;
            watchMyBooking(id);
            try { localStorage.setItem('rp_code', id) } catch (e) { }
            pickerBook.clear(); updatePhase(); renderAll();
        } catch (e) {
            const trErr = t();
            if (e && e.message === 'TIMEOUT') {
                toast(trErr.errTimeout);
            } else if (e && e.message === 'SLOT_TAKEN') {
                toast(trErr.slotLost);
                pickerBook.render();
                updateSummary();
            } else if (e && e.code === 'permission-denied') {
                toast(trErr.errClock);
                console.error(e);
            } else {
                toast(trErr.errSave);
                console.error(e);
            }
        } finally {
            holding = false;
            updateSummary();
        }
    });

    function resetBook() {
        if (cur.id && cur.id !== man.id) unwatch(cur.id);
        cur.id = null;
        form.outcall = false;
        form.station = 'abf';
        if ($('#fName')) $('#fName').value = '';
        if ($('#fPhone')) $('#fPhone').value = '';
        if ($('#fAddr')) $('#fAddr').value = '';
        if ($('#fNotes')) $('#fNotes').value = '';
        if ($('#outcall')) $('#outcall').checked = false;
        syncStationRadio();
        pickerBook.setCtx(ctxBook());
        pickerBook.clear();
        updatePhase();
        updateSummary();
    }
    function updatePhase() {
        const pick = $('#phasePick'), hold = $('#phaseHold'), end = $('#phaseEnd');
        if (!pick || !hold || !end) return;

        const b = cur.id ? byId(cur.id) : null;
        if (!b) {
            pick.hidden = false; hold.hidden = true; end.hidden = true;
            return;
        }

        const tr = t();
        const kv = tr.kv || {};
        const st = effStatus(b);
        const loc = getLoc(b);
        const heldLabel = fmtHeldExact(b.createdAt || Date.now());
        const whereHtml = b.outcall
            ? esc(b.address)
            : esc(loc.name) + ' · <a href="' + loc.mapUrl + '" target="_blank" rel="noopener">' + esc(tr.openMap) + '</a>';
        try {
            pick.hidden = true;
            const sum = '<dl class="kv"><dt>' + esc(kv.service || 'Service') + '</dt><dd>' + esc(b.serviceName) + (b.outcall ? ' (' + esc(tr.outcallTag) + ')' : '') + '</dd><dt>' + esc(kv.when || 'When') + '</dt><dd>' + fmtDay(b.start) + ', ' + fmtTime(b.start) + ' to ' + fmtTime(b.end) + '</dd><dt>' + esc(kv.heldAt || 'Held at') + '</dt><dd>' + esc(heldLabel) + '</dd><dt>' + esc(kv.where || 'Where') + '</dt><dd>' + whereHtml + '</dd><dt>' + esc(kv.price || 'Price') + '</dt><dd>' + money(b.total) + '</dd></dl>';
            if (st === 'held') {
                end.hidden = true; hold.hidden = false;
                hold.innerHTML = '<h2>' + esc(tr.slotHeldTitle) + '</h2><div class="big" data-until="' + nz(b.holdUntil) + '" aria-label="Time left">0:00</div><p class="note">' + tr.slotHeldNote(esc(heldLabel), cfg.hold, money(cfg.deposit)) + '</p>' + sum +
                    '<div class="row"><button class="btn ghost" id="relBtn">' + esc(tr.releaseSlot) + '</button></div>' + bookingShareRow(b);
                tick();
            } else {
                hold.hidden = true; end.hidden = false;
                if (st === 'confirmed' || st === 'completed') {
                    end.innerHTML = ownerMode || b.source === 'owner'
                        ? '<h2>' + esc(tr.addedTitle) + '</h2><p class="code">' + esc(b.id) + '</p>' + sum + '<div class="row"><button class="btn" id="backOwner">' + esc(tr.backOwner) + '</button><button class="btn ghost" id="again">' + esc(tr.addAnother) + '</button></div>'
                        : '<h2>' + esc(tr.bookedTitle) + '</h2><p class="code">' + esc(b.id) + '</p>' + sum +
                        '<p class="note">' + esc(tr.forClientsNote) + '</p><div class="msg">' + esc(tpl('confirm', b)) + '</div>' +
                        '<div class="row"><button class="btn" id="goManage">' + esc(tr.manageBtn) + '</button><button class="btn ghost" id="again">' + esc(tr.makeAnother) + '</button></div>' + bookingShareRow(b);
                } else if (st === 'expired') {
                    end.innerHTML = '<h2>' + esc(tr.holdExpiredTitle) + '</h2><p>' + tr.holdExpiredBody(esc(heldLabel), cfg.hold, money(cfg.deposit)) + '</p>' + sum + '<div class="row"><button class="btn" id="again">' + esc(tr.pickAgain) + '</button></div>';
                } else {
                    end.innerHTML = b.cancelledBy === 'owner'
                        ? '<h2>' + esc(tr.releasedByOwnerTitle) + '</h2><p>' + esc(tr.releasedByOwnerBody(b.id)) + '</p><div class="row"><button class="btn" id="again">' + esc(tr.bookAnother) + '</button></div>'
                        : '<h2>' + esc(tr.slotReleasedTitle) + '</h2><p>' + esc(tr.slotReleasedBody) + '</p><div class="row"><button class="btn" id="again">' + esc(tr.bookAnother) + '</button></div>';
                }
            }
        } catch (err) {
            console.error('updatePhase error:', err);
            pick.hidden = false; hold.hidden = true; end.hidden = true;
            toast(tr.errSave);
        }
    }
    on('#phaseHold', 'click', async e => {
        const id = cur.id;
        if (e.target.id === 'relBtn') {
            const tr = t();
            const ok = await askConfirm(tr.releaseHeldBody, {
                title: tr.releaseHeldTitle,
                confirmText: tr.releaseSlot,
                danger: true
            });
            if (!ok) return;
            await safe(async () => {
                await transition(id, { status: 'cancelled', cancelledBy: 'client', cancelledAt: Date.now() }, { allowFrom: ['held'] });
                const b = byId(id); if (b) b.status = 'cancelled';
                updatePhase(); renderAll();
            });
        }
    });
    on('#phaseEnd', 'click', e => {
        if (e.target.id === 'again') {
            try { localStorage.removeItem('rp_code') } catch (err) { }
            resetBook();
        }
        if (e.target.id === 'goManage') { $('#codeIn').value = cur.id; man.id = cur.id; man.mode = 'view'; ownerMode = false; show('manage') }
        if (e.target.id === 'backOwner') { resetBook(); show('owner') }
    });
    on('#ownerBannerExit', 'click', () => { resetBook(); show('owner') });

    /* ---------- MY BOOKING (client cancels) ---------- */
    const man = { id: null, mode: 'view' };
    function canChange(b) {
        const tr = t();
        if (!b) return { ok: false, why: tr.whyNotFound };
        const st = effStatus(b);
        if (st === 'held') return { ok: false, why: tr.whyHeld };
        if (st !== 'confirmed') return { ok: false, why: tr.whyFinished(st) };
        if (b.start < Date.now()) return { ok: false, why: tr.whyStarted };
        const hrs = (b.start - Date.now()) / 3600e3;
        if (hrs < cfg.cutoffH) return { ok: false, why: tr.whyCutoff(cfg.cutoffH) };
        return { ok: true };
    }
    const statusLabel = st => (t().status && t().status[st]) || String(st || '').replace(/_/g, ' ');

    function renderManage() {
        const out = $('#manageOut'); if (!out) return;
        const tr = t();
        if (!man.id) { out.innerHTML = ''; return }
        const b = byId(man.id);
        if (!b) { out.innerHTML = '<div class="panel"><p>' + esc(tr.errNotFound) + '</p></div>'; return }
        const kv = tr.kv || {};
        const st = effStatus(b), chg = canChange(b);
        const loc = getLoc(b);
        const whereHtml = b.outcall
            ? esc(b.address)
            : esc(loc.name) + ' · <a href="' + loc.mapUrl + '" target="_blank" rel="noopener">' + esc(tr.openMap) + '</a>';
        const sum = '<dl class="kv"><dt>' + esc(kv.code || 'Code') + '</dt><dd class="mono">' + esc(b.id) + '</dd><dt>' + esc(kv.status || 'Status') + '</dt><dd><span class="chip ' + st + '">' + esc(statusLabel(st)) + '</span></dd><dt>' + esc(kv.service || 'Service') + '</dt><dd>' + esc(b.serviceName) + (b.outcall ? ' (' + esc(tr.outcallTag) + ')' : '') + '</dd><dt>' + esc(kv.when || 'When') + '</dt><dd>' + fmtDay(b.start) + ', ' + fmtTime(b.start) + '</dd><dt>' + esc(kv.heldOn || 'Held on') + '</dt><dd>' + esc(fmtHeldExact(b.createdAt)) + '</dd><dt>' + esc(kv.where || 'Where') + '</dt><dd>' + whereHtml + '</dd></dl>';
        let acts = '';
        if (st === 'held') {
            acts = '<p>' + esc(tr.manageHeldNote) + '</p><div class="row"><button class="btn ghost" id="relHeld">' + esc(tr.releaseThisHold) + '</button></div>';
        } else if (chg.ok) {
            acts = man.mode === 'cancel'
                ? '<p><b>' + esc(tr.cancelPromptBold) + '</b>' + esc(tr.cancelPromptRest) + '</p><div class="row"><button class="btn danger" id="cancelYes">' + esc(tr.cancelConfirmYes) + '</button><button class="btn ghost" id="cancelNo">' + esc(tr.cancelKeep) + '</button></div>'
                : '<div class="row"><button class="btn ghost" id="cancelGo">' + esc(tr.cancelAndRelease) + '</button></div><p class="note">' + esc(tr.manageRescheduleNote(cfg.cutoffH)) + '</p>';
        } else {
            acts = '<p>' + esc(chg.why) + '</p>';
        }

        const share =
            '<div class="row">' +
            '<button type="button" class="btn copy-code sm" data-copy="' + esc(b.id) + '">' + esc(tr.copyCode) + '</button>' +
            '<a class="btn sm" target="_blank" rel="noopener" href="' + waContactOwnerUrl(b) + '">' + esc(tr.msgOwner) + '</a>' +
            '</div>';

        out.innerHTML = '<div class="panel"><h2>' + esc(tr.tabManage) + '</h2>' + sum + acts + share + '</div>';
    }
    let lookupWatch = null;
    async function findCode() {
        const tr = t();
        let c = $('#codeIn').value.trim().toUpperCase().replace(/\s/g, '');
        if (c && !c.startsWith('RP-') && (c.length === 4 || c.length === 6)) c = 'RP-' + c;
        if (c && !idOk(c)) { man.id = null; man.mode = 'view'; toast(tr.errBadCode); renderManage(); return }
        man.id = c || null; man.mode = 'view';
        if (!man.id) { renderManage(); return }
        if (MODE !== 'owner') {
            try {
                const snap = await col('bookings').doc(man.id).get();
                if (snap.exists) {
                    const data = { ...snap.data(), id: snap.id };
                    bookings = bookings.filter(b => b.id !== man.id).concat([data]);
                } else {
                    bookings = bookings.filter(b => b.id !== man.id);
                }
            } catch (e) {
                console.error('lookup error:', e);
                toast(tr.errLookup);
            }
        }
        if (lookupWatch && lookupWatch !== cur.id && lookupWatch !== man.id) unwatch(lookupWatch);
        lookupWatch = man.id;
        watchMyBooking(man.id);
        renderManage();
    }
    on('#codeGo', 'click', findCode);
    on('#codeIn', 'keydown', e => { if (e.key === 'Enter') findCode() });
    on('#manageOut', 'click', async e => {
        const id = e.target.id, b = byId(man.id), tr = t();
        if (id === 'cancelGo') { man.mode = 'cancel'; renderManage() }
        if (id === 'cancelNo') { man.mode = 'view'; renderManage() }
        if (id === 'relHeld' && b) {
            const ok = await askConfirm(tr.releaseHeldBody, { title: tr.releaseHeldTitle, confirmText: tr.releaseSlot, danger: true });
            if (!ok) return;
            await safe(async () => {
                await transition(b.id, { status: 'cancelled', cancelledBy: 'client', cancelledAt: Date.now() }, { allowFrom: ['held'] });
                b.status = 'cancelled'; renderManage(); renderAll(); toast(tr.slotReleased);
            });
        }
        if (id === 'cancelYes' && b) {
            const ok = await askConfirm(tr.finalCancelBody(b.id), {
                title: tr.finalCancelTitle,
                confirmText: tr.finalCancelBtn,
                danger: true
            });
            if (!ok) return;
            await safe(async () => {
                if (!canChange(b).ok) { toast(tr.errTooLate); return }
                await transition(b.id, { status: 'cancelled', cancelledBy: 'client', cancelledAt: Date.now(), depositOutcome: 'credit' }, { allowFrom: ['confirmed'] });
                b.status = 'cancelled'; man.mode = 'view'; renderManage(); renderAll(); toast(tr.slotReleased);
            });
        }
    });

    /* ---------- OWNER ---------- */
    const own = { dayMs: dayStart(Date.now()), msgId: null, tpl: 'confirm' };
    function renderOwnerDays() {
        const el = $('#oDays'); if (!el) return;
        const list = days14();
        if (!list.includes(own.dayMs)) own.dayMs = list[0];
        const tr = t(), dArr = tr.days || DAYS;
        el.innerHTML = '<div class="days">' + list.map((d, i) => {
            const p = parts(d);
            const n = bookings.filter(b => isActive(b) && b.start >= d && b.start < d + DAY).length;
            const wholeBlocked = isWholeDayBlocked(d);
            const hasBlock = blocks.some(x => x.start < d + DAY && x.end > d);
            const label = wholeBlocked ? tr.closed : (hasBlock && !n ? tr.closedDay : tr.bookedCount(n));
            return '<button class="day" data-d="' + d + '" aria-pressed="' + (d === own.dayMs) + '" data-closed="' + (wholeBlocked ? '1' : '0') + '"><span>' + (i === 0 ? tr.today : dArr[p.wd]) + '</span><b>' + p.d + '</b><i>' + esc(label) + '</i></button>';
        }).join('') + '</div>';
    }

    function bookingCard(b) {
        const tr = t();
        const st = effStatus(b), L = (tr.status && tr.status[st]) || st;
        const locName = b.outcall ? b.address : getLoc(b).name;
        let a = '';
        if (st === 'held') a += '<button class="btn sm" data-act="paid" data-id="' + esc(b.id) + '">Mark deposit paid</button><button class="btn ghost sm" data-act="cancel" data-id="' + esc(b.id) + '">Release hold</button>';
        if (st === 'expired') a += '<button class="btn ghost sm" data-act="paid" data-id="' + esc(b.id) + '">Deposit arrived late</button>';
        if (st === 'confirmed') a += '<button class="btn ghost sm" data-act="done" data-id="' + esc(b.id) + '">Done</button><button class="btn ghost sm" data-act="noshow" data-id="' + esc(b.id) + '">No-show</button><button class="btn danger sm" data-act="cancel" data-id="' + esc(b.id) + '">Cancel and release</button>';
        if (st === 'completed' || st === 'cancelled' || st === 'expired' || st === 'no_show') a += '<button class="btn danger sm" data-act="delete" data-id="' + esc(b.id) + '">Delete</button>';
        a += '<button class="btn ghost sm" data-act="msg" data-id="' + esc(b.id) + '">' + (own.msgId === b.id ? 'Hide message' : 'WhatsApp message') + '</button>';
        let panel = '';
        if (own.msgId === b.id) {
            const text = tpl(own.tpl, b), num = waNum(b.phone);
            panel = '<div class="msgpanel"><div class="tpltabs">' + TPL_LABELS.map(([k, l]) => '<button class="btn ghost sm" data-act="tpl" data-k="' + k + '" aria-pressed="' + (own.tpl === k) + '">' + l + '</button>').join('') + '</div><div class="msg" id="msgText">' + esc(text) + '</div><div class="row"><button class="btn sm" data-act="copy">Copy</button>' + (num ? '<a class="btn ghost sm" style="text-decoration:none" target="_blank" rel="noopener" href="https://api.whatsapp.com/send?phone=' + num + '&text=' + encodeURIComponent(text) + '">Open WhatsApp</a>' : '') + '</div></div>';
        }
        return '<article class="item st-' + st + '"><div class="when"><b>' + fmtTime(b.start) + '</b><span class="note">to ' + fmtTime(b.end) + '</span></div><div class="what"><div class="line"><strong>' + esc(b.name) + '</strong><span class="chip ' + st + '">' + L + (st === 'held' ? ' <span data-until="' + nz(b.holdUntil) + '"></span>' : '') + '</span>' + (b.outcall ? '<span class="tag">' + esc(tr.outcallTag) + '</span>' : '') + (b.moves ? '<span class="tag">Moved</span>' : '') + '</div><div class="note">' + esc(b.serviceName) + ' · ' + money(b.total) + (b.phone ? ' · ' + esc(b.phone) : '') + (locName ? ' · ' + esc(locName) : '') + '</div>' + (b.notes ? '<div class="note">Note: ' + esc(b.notes) + '</div>' : '') + '<div class="note mono">' + esc(b.id) +
            ' · held ' + esc(fmtStamp(b.createdAt)) +
            ' · calendar blocked ' + fmtTime(b.blockStart) + ' to ' + fmtTime(b.blockEnd) +
            '</div><div class="acts">' + a + '</div>' + panel + '</div></article>';
    }
    function renderOwnerList() {
        const title = $('#oTitle'), listEl = $('#oList');
        if (!title || !listEl) return;

        const tr = t();
        const q = ($('#oSearch')?.value || '').trim().toLowerCase();
        const clearBtn = $('#oSearchClear');
        if (clearBtn) clearBtn.hidden = !q;

        if (q) {
            title.textContent = tr.searchResults(q);
            const hits = bookings
                .filter(b =>
                    (b.id || '').toLowerCase().includes(q) ||
                    (b.name || '').toLowerCase().includes(q) ||
                    (b.phone || '').toLowerCase().includes(q)
                )
                .sort((a, b) => a.start - b.start);
            listEl.innerHTML = hits.length
                ? hits.map(b => bookingCard(b)).join('')
                : '<p class="empty">' + esc(tr.noMatch(q)) + '</p>';
            tick();
            return;
        }

        const d = own.dayMs, p = parts(d);
        const dArr = tr.days || DAYS, mArr = tr.months || MONTHS;
        title.textContent = dArr[p.wd] + ', ' + p.d + ' ' + mArr[p.m];
        const items = [];
        bookings.filter(b => b.start >= d && b.start < d + DAY).forEach(b => items.push({ t: b.start, html: bookingCard(b) }));
        blocks.filter(x => x.start < d + DAY && x.end > d).forEach(x => {
            const whole = x.start <= d && x.end >= d + DAY;
            items.push({ t: Math.max(x.start, d), html: '<article class="item"><div class="when"><b>' + (whole ? tr.allDay : fmtTime(x.start)) + '</b>' + (whole ? '' : '<span class="note">to ' + fmtTime(x.end) + '</span>') + '</div><div class="what"><div class="line"><strong>' + esc(tr.closed) + '</strong><span class="chip block">Blocked</span></div>' + (x.reason ? '<div class="note">' + esc(x.reason) + '</div>' : '') + '<div class="acts"><button class="btn ghost sm" data-act="unblock" data-id="' + esc(x.id) + '">Remove block</button></div></div></article>' });
        });
        items.sort((a, b) => a.t - b.t);
        listEl.innerHTML = items.length ? items.map(i => i.html).join('') : '<p class="empty">' + esc(tr.nothingBooked) + '</p>';

        const isWholeDayBlocked = blocks.some(x => x.start <= d && x.end >= d + DAY);
        const blockDayBtn = $('#oBlockDay');
        if (blockDayBtn) {
            blockDayBtn.disabled = isWholeDayBlocked;
            blockDayBtn.textContent = isWholeDayBlocked ? tr.wholeDayBlocked : tr.blockWholeDay;
        }

        tick();
    }
    on('#oDays', 'click', e => {
        const b = e.target.closest('.day');
        if (!b) return;
        own.dayMs = +b.dataset.d;
        own.msgId = null;
        renderOwnerDays();
        renderOwnerList();
        $('#oDays .day[data-d="' + own.dayMs + '"]')?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    });
    on('#oAdd', 'click', () => { resetBook(); show('book') });
    async function addBlock(start, end, reason) {
        const hit = bookings.filter(b => isActive(b) && b.blockStart < end && start < b.blockEnd).length;
        await safe(async () => {
            await col('blocks').doc('b' + Date.now().toString(36)).set({
                start,
                end,
                dateLabel: fmtDay(start) + ' (' + fmtTime(start) + ' - ' + fmtTime(end) + ')',
                reason: reason || '',
                createdAt: Date.now()
            });
            toast(hit ? 'Blocked. ' + hit + ' existing booking' + (hit > 1 ? 's fall' : ' falls') + ' inside this time, so message ' + (hit > 1 ? 'those clients' : 'that client') + ' first.' : 'Blocked. Clients can no longer book this time.');
        });
    }
    on('#oBlockDay', 'click', async () => {
        const d = own.dayMs;
        if (blocks.some(x => x.start <= d && x.end >= d + DAY)) {
            toast('This whole day is already blocked.');
            return;
        }
        const ok = await askConfirm('Block the entire day (' + fmtDay(d) + ')?', {
            title: 'Block whole day',
            confirmText: 'Block day',
            danger: true
        });
        if (!ok) return;
        addBlock(d, d + DAY, $('#bWhy').value.trim());
    });
    on('#oSearch', 'input', () => renderOwnerList());
    on('#oSearchClear', 'click', () => {
        const s = $('#oSearch');
        if (s) {
            s.value = '';
            s.focus();
        }
        renderOwnerList();
    });
    on('#oBlockHrs', 'click', async () => {
        const d = own.dayMs, f = $('#bFrom').value.split(':').map(Number), tVal = $('#bTo').value.split(':').map(Number);
        if (f.length < 2 || tVal.length < 2 || isNaN(f[0]) || isNaN(tVal[0])) { toast('Choose a start and end time.'); return }
        const p = parts(d), s = mk(p.y, p.m, p.d, f[0], f[1]), e = mk(p.y, p.m, p.d, tVal[0], tVal[1]);
        if (e <= s) { toast('The end time must be after the start time.'); return }
        const ok = await askConfirm('Block ' + fmtDay(s) + ' from ' + fmtTime(s) + ' to ' + fmtTime(e) + '?', {
            title: 'Block hours',
            confirmText: 'Block hours',
            danger: true
        });
        if (!ok) return;
        addBlock(s, e, $('#bWhy').value.trim());
    });
    on('#oList', 'click', async e => {
        const btn = e.target.closest('[data-act]'); if (!btn) return;
        const act = btn.dataset.act, id = btn.dataset.id, b = byId(id);
        if (act === 'msg') { own.msgId = own.msgId === id ? null : id; if (own.msgId && b) { own.tpl = ({ held: 'hold', expired: 'expired', cancelled: 'released', no_show: 'late' })[effStatus(b)] || 'confirm' } renderOwnerList() }
        if (act === 'tpl') { own.tpl = btn.dataset.k; renderOwnerList() }
        if (act === 'copy') { const el = $('#msgText'); copyText(el.textContent, el) }
        if (act === 'paid') {
            const ok = await askConfirm('Mark deposit paid and confirm booking ' + id + '?', { title: 'Confirm deposit', confirmText: 'Mark paid' });
            if (!ok) return;
            await safe(async () => {
                await transition(id, { status: 'confirmed', holdUntil: 0, depositPaidAt: Date.now(), depositNote: 'Marked paid by owner' }, { allowFrom: ['held', 'expired'], keep: true });
                toast('Booking confirmed');
            });
        }
        if (act === 'cancel') {
            const ok = await askConfirm('Cancel booking ' + id + ' and release this slot?', { title: 'Cancel booking', confirmText: 'Cancel & release', danger: true });
            if (!ok) return;
            await safe(async () => {
                await transition(id, { status: 'cancelled', cancelledBy: 'owner', cancelledAt: Date.now() }, { allowFrom: ['held', 'confirmed'] });
                toast(t().slotReleased);
            });
        }
        if (act === 'done') {
            const ok = await askConfirm('Mark booking ' + id + ' as Done?', { title: 'Complete session', confirmText: 'Mark done' });
            if (!ok) return;
            await safe(() => transition(id, { status: 'completed' }, { allowFrom: ['confirmed'] }));
        }
        if (act === 'noshow') {
            const ok = await askConfirm('Mark booking ' + id + ' as No-show and forfeit deposit?', { title: 'No-show', confirmText: 'Mark no-show', danger: true });
            if (!ok) return;
            await safe(() => transition(id, { status: 'no_show', depositOutcome: 'forfeited' }, { allowFrom: ['confirmed'] }));
        }
        if (act === 'unblock') {
            const ok = await askConfirm('Remove this time block? Clients will be able to book it again.', { title: 'Remove block', confirmText: 'Remove block', danger: true });
            if (!ok) return;
            await safe(() => col('blocks').doc(id).delete().then(() => toast('Block removed')));
        }
        if (act === 'delete') {
            const ok = await askConfirm('Permanently delete booking ' + id + '?', { title: 'Delete booking', confirmText: 'Delete', danger: true });
            if (!ok) return;
            await safe(async () => {
                await transition(id, null);
                bookings = bookings.filter(x => x.id !== id);
                if (own.msgId === id) own.msgId = null;
                renderOwnerDays();
                renderOwnerList();
                toast('Booking deleted');
            }, 'Could not delete booking.');
        }
    });
    const RULE_KEYS = ['buffer', 'hold', 'cutoffH', 'outcallNoticeH', 'deposit', 'outcallFee'];
    function fillRules() { RULE_KEYS.forEach(k => { const el = $('#r_' + k); if (el && document.activeElement !== el) el.value = cfg[k] }) }
    RULE_KEYS.forEach(k => on('#r_' + k, 'change', async e => {
        if (String(e.target.value).trim() === '') { e.target.value = cfg[k]; return }
        const v = Math.max(+e.target.min || 0, Math.min(+e.target.max || 9999, Math.round(+e.target.value)));
        if (isNaN(v)) { e.target.value = cfg[k]; return }
        const ok = await askConfirm('Save rule "' + k + '" as ' + v + '?', { title: 'Update setting', confirmText: 'Save rule' });
        if (!ok) {
            e.target.value = cfg[k];
            return;
        }
        e.target.value = v;
        safe(() => col('settings').doc('main').set({ [k]: v }, { merge: true }), 'Could not save the rule.');
    }));

    /* ---------- timers and expiry ---------- */
    const sweeping = new Set();
    function sweep() {
        if (MODE !== 'owner' || !ownerSignedIn) return;
        const now = Date.now();
        bookings.forEach(b => {
            if (b.status === 'held' && nz(b.holdUntil) <= now && !sweeping.has(b.id)) {
                sweeping.add(b.id);
                transition(b.id, { status: 'expired', expiredAt: now }, { onlyIfExpired: true })
                    .catch(() => { }).finally(() => setTimeout(() => sweeping.delete(b.id), 4000));
            }
        });
    }
    function tick() {
        const now = Date.now();
        $$('[data-until]').forEach(el => { const l = Math.max(0, +el.dataset.until - now); el.textContent = Math.floor(l / 60000) + ':' + pad(Math.floor(l % 60000 / 1000)) });
        if (cur.id) { const b = byId(cur.id); if (b && b.status === 'held' && b.holdUntil <= now) { sweep(); updatePhase(); renderAll() } }
    }
    setInterval(tick, 1000);
    setInterval(() => { sweep(); renderAll() }, 15000);

    function renderAll() {
        if (pickerBook && view === 'book' && !$('#phasePick')?.hidden) { pickerBook.render(); updateSummary() }
        if (view === 'manage') { renderManage() }
        if (view === 'owner') { renderOwnerDays(); renderOwnerList() }
    }
    function afterData() { sweep(); if (cur.id) updatePhase(); renderAll() }

    async function pruneOldBookings() {
        if (MODE !== 'owner' || !ownerSignedIn) return;
        const now = Date.now(), quick = now - KEEP_DEAD_DAYS * DAY, long = now - KEEP_DONE_DAYS * DAY;
        try {
            const snap = await col('bookings').get();
            const old = snap.docs.filter(d => {
                const b = d.data(), tVal = nz(b.end) || nz(b.start);
                if (!ST_OK.includes(b.status)) return true;
                if (b.status === 'cancelled' || b.status === 'expired') return tVal < quick;
                if (b.status === 'held') return nz(b.holdUntil) < quick;
                return tVal < long;
            });
            for (const d of old) { try { await transition(d.id, null) } catch (e) { console.error('prune', d.id, e) } }
            if (old.length) console.log('Cleaned up ' + old.length + ' old booking(s).');
        } catch (e) {
            console.error('pruneOldBookings error:', e);
        }
    }

    async function reconcile() {
        if (MODE !== 'owner' || !ownerSignedIn) return;
        try {
            const GRACE = 60000, now = Date.now();
            const us = await col('busy_slots').get();
            const bs = await col('bookings').get();
            const U = toList(us), B = toList(bs).filter(isActive);
            const want = new Map(), clash = [], ops = [];
            B.forEach(b => { const k = slotLockId(b.start); if (want.has(k)) clash.push(b.id); else want.set(k, b) });
            const put = (k, b) => ops.push(bt => bt.set(col('busy_slots').doc(k), lockOf(b)));
            want.forEach((b, k) => {
                const u = U.find(x => x.id === k);
                if (!u) { if (now - nz(b.createdAt) > GRACE) put(k, b); return }
                const same = u.since === b.createdAt || u.bookingId === b.id;
                if (!same && isBusyDocActive(u)) { clash.push(b.id); return }
                if (!same || u.bookingId !== undefined || u.status !== b.status || nz(u.holdUntil) !== nz(b.holdUntil)) put(k, b);
            });
            U.forEach(u => {
                if (!want.has(u.id) && (u.since == null || now - nz(u.since) > GRACE)) ops.push(bt => bt.delete(col('busy_slots').doc(u.id)));
            });
            for (let i = 0; i < ops.length; i += 400) {
                const bt = makeBatch();
                ops.slice(i, i + 400).forEach(f => f(bt));
                await bt.commit();
            }
            if (clash.length) toast('Warning: more than one active booking shares the same time slot. Please check the calendar.');
        } catch (e) { console.error('reconcile error:', e) }
    }

    /* ---------- start ---------- */
    function showFatal() {
        const tr = t();
        const o = document.createElement('div');
        o.style.cssText = 'position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;background:#1b0f09;color:#f6ebd9;font:16px/1.5 system-ui,sans-serif';
        const box = document.createElement('div'); box.style.maxWidth = '420px';
        const h = document.createElement('h2'); h.textContent = tr.fatalTitle; h.style.color = '#f3d27a';
        const p = document.createElement('p'); p.textContent = tr.fatalBody;
        const a = document.createElement('a'); a.href = 'https://api.whatsapp.com/send?phone=' + waNum(OWNER_WA); a.target = '_blank'; a.rel = 'noopener'; a.textContent = tr.fatalWa; a.style.color = '#f3d27a';
        box.append(h, p, a); o.appendChild(box); document.body.appendChild(o);
    }
    async function start() {
        try { db = initFirestoreDB(); } catch (e) { console.error('firebase init failed', e); db = null; }
        if (!db && !USE_LOCAL_MOCK) { showFatal(); return }
        if (!db) {
            usingMem = true; db = memDB();
            toast('Local mock DB active (no Firestore writes)');
            const t0 = dayStart(Date.now());
            const seeded = await col('bookings').get();
            if (seeded.docs.length === 0) {
                const ex = (dOff, h, svc, out, name, addr) => {
                    const p = parts(t0 + dOff * DAY), st = mk(p.y, p.m, p.d, h, 0), r = rangeFor(st, svc, out);
                    return { service: svc, serviceName: SERVICES[svc].name, outcall: out, station: out ? '' : 'abf', address: addr || '', name, phone: '012 345 6789', notes: 'Example data', start: st, end: r.end, blockStart: r.blockStart, blockEnd: r.blockEnd, total: SERVICES[svc].price + (out ? 15 : 0), deposit: 30, status: 'confirmed', holdUntil: 0, depositPaidAt: Date.now(), moves: 0, source: 'web', createdAt: Date.now() }
                };
                col('bookings').doc('RP-EX01').set(ex(1, 18, 'deep', false, 'Example: Aiman'));
                col('bookings').doc('RP-EX02').set(ex(5, 20, 'deep', true, 'Example: Farah', 'Taman Example, Bintulu'));
                col('blocks').doc('bex1').set({ start: t0 + 3 * DAY, end: t0 + 4 * DAY, reason: 'Example: family day' });
            }
        }
        syncStationRadio();
        applyStaticLang();
        renderSvc(); renderRules();
        pickerBook = makePicker($('#pickerBook'), () => updateSummary());
        pickerBook.setCtx(ctxBook());

        let savedCode = '';
        try { savedCode = (localStorage.getItem('rp_code') || '').trim().toUpperCase(); } catch (e) { }
        if (!idOk(savedCode)) savedCode = '';
        if (savedCode && $('#codeIn')) $('#codeIn').value = savedCode;

        const urlCode = new URLSearchParams(location.search).get('code');
        const v = location.hash.slice(1);
        if (urlCode && $('#codeIn') && MODE !== 'owner') {
            $('#codeIn').value = urlCode.trim().toUpperCase();
            show('manage');
            await findCode();
        } else {
            if (savedCode && MODE !== 'owner') {
                cur.id = savedCode;
                try {
                    const snap = await col('bookings').doc(savedCode).get();
                    const data = snap.exists ? { ...snap.data(), id: snap.id } : null;
                    const es = data ? effStatus(data) : null;
                    const live = data && (es === 'held' || (es === 'confirmed' && nz(data.end) > Date.now()));
                    if (live) bookings = bookings.filter(b => b.id !== savedCode).concat([data]);
                    else { cur.id = null; try { localStorage.removeItem('rp_code') } catch (e) { } }
                } catch (e) { console.error('restore hold error:', e); }
                if (cur.id) watchMyBooking(savedCode);
            }
            show(VIEWS.includes(v) ? v : HOME);
        }
        updateSummary();

        if (MODE === 'owner' && !usingMem) {
            initGate(ok => { if (ok) pruneOldBookings().then(reconcile).catch(e => console.error(e)); });
        } else {
            if (MODE === 'owner') { ownerSignedIn = true; const g = $('#ownerGate'); if (g) g.hidden = true; pruneOldBookings().then(reconcile).catch(e => console.error(e)); }
            attachFirestoreListeners();
        }
    }

    start();
})();