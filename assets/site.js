(function () {
  const FB_PAGE_URL = 'https://www.facebook.com/profile.php?id=61581888696342';
  const MAPS_PLACE_URL = 'https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu&g_ep=EgoyMDI2MTIwMi4wIKXMDSoASAFQAw%3D%3D';
  const YELP_PAGE_URL = 'https://www.yelp.com/biz/price-point-outlet-williamsburg';
  const LANG_KEY = 'ppo_lang_v3';

  const PAGES = [
    { id: 'showroom', href: '/', key: 'nav_showroom', l1: 'nav_showroom_1', l2: 'nav_showroom_2', accent: '#ff1fa9' },
    { id: 'how-we-do-it', href: '/how-we-do-it', key: 'nav_how', l1: 'nav_how_1', l2: 'nav_how_2', accent: '#00d09c' },
    { id: 'wholesale', href: '/wholesale-pallets', key: 'nav_wholesale', l1: 'nav_wholesale_1', l2: 'nav_wholesale_2', accent: '#ffde59' },
    { id: 'reviews', href: '/reviews', key: 'nav_reviews', l1: 'nav_reviews_1', l2: 'nav_reviews_2', accent: '#00d09c' },
    { id: 'community', href: '/community', key: 'nav_community', l1: 'nav_community_1', l2: 'nav_community_2', accent: '#ff1fa9' },
    { id: 'jobs', href: '/jobs', key: 'nav_jobs', l1: 'nav_jobs_1', l2: 'nav_jobs_2', accent: '#00d09c' },
    { id: 'amanda', href: '/meet-amanda', key: 'nav_amanda', l1: 'nav_amanda_1', l2: 'nav_amanda_2', accent: '#ffde59' },
    { id: 'visit', href: '/visit', key: 'nav_visit', l1: 'nav_visit_1', l2: 'nav_visit_2', accent: '#00d09c' }
  ];

  const I18N = {
    en: {
      nav_showroom: 'Hot Deals',
      nav_showroom_1: 'HOT',
      nav_showroom_2: 'DEALS',
      nav_how: 'This Is How We Do It!',
      nav_how_1: 'THIS IS HOW',
      nav_how_2: 'WE DO IT!',
      nav_wholesale: 'Wholesale Pallet Resales',
      nav_wholesale_1: 'WHOLESALE',
      nav_wholesale_2: 'PALLETS',
      nav_amanda: 'Meet the Owner: Amanda Fekete',
      nav_amanda_1: 'MEET THE OWNER',
      nav_amanda_2: 'AMANDA FEKETE',
      nav_reviews: 'What Our Customers Say About Us',
      nav_reviews_1: 'WHAT OUR CUSTOMERS',
      nav_reviews_2: 'SAY ABOUT US',
      nav_community: "Price Point's Charitable Mission",
      nav_community_1: "PRICE POINT'S",
      nav_community_2: 'CHARITABLE MISSION',
      nav_jobs: 'Job Opportunities',
      nav_jobs_1: 'JOB',
      nav_jobs_2: 'OPPORTUNITIES',
      nav_visit: 'Visit & Contact Us',
      nav_visit_1: 'VISIT &',
      nav_visit_2: 'CONTACT US',
      hdr_loc_kicker: 'Directions & Contact →',
      hdr_address: '7521-E Richmond Rd · Williamsburg, VA',
      hdr_hours_kicker: 'Suite E Store Hours',
      hdr_hours_full: 'Thu–Sat 10a – 6p · Sun 10a – 5p',
      hdr_open_now: 'Open Now · Suite E',
      hdr_intake: 'Closed Mon–Wed · Suite E Hours',
      hdr_special_open: 'Open Today · Special Hours',
      hdr_special_hours: 'Special Hours Today',
      hdr_holiday_closed: 'Closed Today · Holiday Hours',
      hdr_temp_closed: 'Temporarily Closed · Suite E',
      hdr_today_prefix: 'Today',

      // Footer
      ftr_blurb: "Williamsburg's woman-owned brand-name liquidation outlet—every item inspected and priced 40–70% below retail every day.",
      ftr_explore: 'Explore Pages',
      ftr_storefront: 'Suite E Storefront',
      ftr_hours: 'Thu–Sat: 10:00 AM – 6:00 PM · Sun: 10:00 AM – 5:00 PM',
      ftr_intake: 'Mon–Wed: Closed (Suite 9 warehouse receiving)',
      ftr_copy_l: '© 2026 DP Productions Inc. DBA Price Point Outlet · Williamsburg, VA 23188',
      ftr_copy_r: 'Virginia Woman-Owned Small Business · Amanda Fekete, Owner',
      ftr_alt_lang: 'Español: Ver esta página en español',
      ftr_portal: 'Employee Portal',
      ftr_fb: 'Facebook ↗',
      ftr_gmaps: 'Google Maps ↗',
      ftr_yelp: 'Yelp ↗',

      // Showroom Page
      sr_h1_a: 'Name-Brand Finds and Everyday Essentials at ',
      sr_h1_hl: '40–70% Below',
      sr_h1_b: ' Retail. Restocked Daily.',
      dept_1_h: 'Kitchen & Small Appliances',
      dept_2_h: 'Everyday Essentials',
      dept_3_h: 'Home, Bedding & Decor',
      dept_4_h: 'Toys, LEGO & Baby',
      dept_5_h: 'Tools & Home Improvement',
      dept_6_h: 'Electronics & Tech',
      dept_7_h: 'Health & Personal Care',
      dept_8_h: 'Patio, Lawn & Seasonal',
      dept_9_h: 'Pet Supplies',
      dept_10_h: 'Discount Treasure Bins',
      dept_11_h: 'Amazon Mystery Boxes',
      sr_feed_kicker: 'Live From Suite E · Restocked Daily',
      sr_feed_h2: 'Hot Deals & Rare Finds',
      sr_feed_sub: 'Click any item below to view the live Facebook post, photos, and availability—first come, first served in store!',
      sr_syncing: 'Syncing live deals from Facebook...',
      sr_empty: 'No deals match that price filter right now.',
      sr_portals_h2: 'Explore Our Store & Community',
      flt_all: 'Hot Deals!',
      flt_u40: 'Under $40',
      flt_o40: '$40+',
      srt_new: 'Sort: Newest',
      srt_low: 'Price: Low → High',
      srt_high: 'Price: High → Low',
      time_just_now: 'Just now',
      card_posted: 'Posted Price',
      card_sold: 'SOLD',
      card_prev_photo: 'Previous photo',
      card_next_photo: 'Next photo',
      card_open_fb: 'Open deal on Facebook',
      card_foot_l1: 'In store purchase only.',
      card_foot_l2: 'Limited Quantities. No holds.',
      card_foot_l3_a: 'Products sell fast, so ',
      card_foot_link: 'visit us',
      card_foot_l3_b: ' soon!',
      prt_1_tag: 'Inside Our Process',
      prt_1_h: 'This Is How We Do It →',
      prt_1_p: 'Big-box overstock, every item inspected, dramatic deals in our discount bins, and low overhead—everything priced 40–70% below retail every day.',
      prt_2_tag: 'Owner & Founder',
      prt_2_h: '“Hi, I’m Amanda!” →',
      prt_2_p: 'How local neighbors and 15 years of operations leadership built our store.',
      prt_3_h: 'Thousands Donated →',
      prt_3_p: 'Our proud donation partnerships supporting Habitat PGW ReStore & CHKD retail shelves.',
      prt_4_tag: 'Suite 9 · Bulk & Resellers',
      prt_4_h: 'Wholesale Pallets →',
      prt_4_p: 'Cash-and-carry liquidation pallets, Gaylord overstock boxes & reseller lots at our Suite 9 dock—zero LTL freight fees.',
      hm_photos_kicker: 'Inside Suite E · Williamsburg, VA',
      hm_photos_h2: 'Inside Our Showroom',
      hm_photos_sub: 'Take a peek inside our Suite E storefront at The Historic Candle Factory—fresh name-brand shelves, kitchen appliances, LEGO & toys, and treasure bins restocked weekly.',
      hm_photos_cta: 'See More Photos on Google Maps ↗',

      // How We Do It Page
      how_h1: 'This Is How We Do It',
      how_s1_h: 'We Buy Overstock & Excess Inventory',
      how_s1_p_a: 'We purchase ',
      how_s1_p_hl: 'large quantities',
      how_s1_p_b: ' from big box stores in various conditions.',
      how_s1_pause: 'Pause',
      how_s1_replay: 'Replay',
      how_s1_box_l1: 'OVERSTOCK',
      how_s1_box_l2: 'LIQUIDATION',
      how_s1_svg_alt: 'Price Point Outlet mascot backing a pallet of Overstock Liquidation out of a big-box semi-truck on his rolling dollar-coin base while sweating, then turning to the camera smiling and wiping his brow.',
      how_s2_h_hl: 'Every Item',
      how_s2_h_b: ' Is Inspected',
      how_s2_p: 'All products are checked and priced against big box retail values.',
      how_s2_tested: '✓ Power & Motor Verified',
      how_s2_wm_title: 'KitchenAid Artisan 5 Qt Mixer',
      how_s2_wm_retail: 'Big-Box Retail Price',
      how_s2_wm_cart: 'Add to cart',
      how_s2_svg_alt: 'Photorealistic warehouse workbench where the animated Price Point Outlet mascot unpacks a red stand mixer, plugs it into the wall outlet to test that it works, and gasps in surprise at the $325 Walmart retail price.',
      how_s3_h_hl: 'Dramatic Deals',
      how_s3_h_b: ' in Our Discount Bins',
      how_s3_p: 'Hunt for hidden gems at ridiculous prices!',
      how_s4_every: 'EVERYTHING',
      how_s4_svg_alt: 'Price Point Outlet mascot rolling past four 6x3 light-grey raised discount bins labeled Everything $4, $3, $2, and $1, looking surprised at each price and eagerly filling a large royal-blue tote bag.',
      how_s4_h_a: 'Low Overhead Means ',
      how_s4_h_hl: 'Big Savings',
      how_s4_p: 'We keep it simple so prices stay low.',
      how_s5_beam: 'OVERHEAD',
      how_s5_svg_alt: 'Customer POV at the checkout counter with a $195 KitchenAid mixer as an OVERHEAD steel beam swings low and out left; the mascot coolly ducks, waves with one hand, and the customer removes one of three $20 bills.',
      how_s5_h_a: 'The ',
      how_s5_h_hl: 'Lowest Price Point',
      how_s5_h_b: ' Is Our Goal',
      how_s5_p: 'Everything priced 40–70% below retail every day!',
      how_s3_tag_kicker: '40–70% BELOW RETAIL',
      how_s3_tag_l1: 'UNBEATABLE',
      how_s3_tag_l2: 'PRICES!',
      how_s3_svg_alt: 'Close-up of the KitchenAid Artisan box as the mascot stamps a bright UNBEATABLE PRICES! tag with a realistic price gun, followed by a zoom-out to the mascot smiling with a nod and a wink.',
      how_cta: 'Check out our Hot Deals and Rare Finds →',
      faq_kicker: 'Williamsburg Shopper Guide',
      faq_h2: 'Frequently Asked Questions',
      faq_q1: 'What kind of store is Price Point Outlet in Williamsburg, VA?',
      faq_a1: 'Price Point Outlet (DP Productions Inc.) is a woman-owned discount liquidation outlet and treasure-hunt bin store at 7521-E Richmond Rd, Suite E, Williamsburg, VA 23188—serving Williamsburg, Norge, Lightfoot, Toano, Yorktown, Newport News, and Hampton Roads with name-brand merchandise priced 40–70% below retail every day.',
      faq_q2: 'Are small appliances, tools, and electronics tested before sale?',
      faq_a2: 'Yes. Before merchandise moves onto our Suite E showroom floor, our team inspects and plug-in tests appliances, power tools, and electronics in-house in our Suite 9 receiving warehouse and prices every item against big-box retail values.',
      faq_q3: 'How do your discount treasure bins work?',
      faq_a3: 'Alongside our organized showroom shelves across 19 departments, our raised discount bins are stocked with hidden gems, household essentials, toys, and everyday gadgets priced at flat $4, $3, $2, and $1 tiers.',
      faq_q4: 'What are your store hours and when do new items hit the floor?',
      faq_a4: 'Our Suite E storefront is open Thursday–Saturday from 10:00 AM to 6:00 PM and Sunday from 10:00 AM to 5:00 PM. We close Monday–Wednesday to receive, inspect, and restock new truckloads in Suite 9, and we post fresh arrivals to our live Hot Deals feed.',
      faq_q5: 'Can you hold items posted on the Hot Deals feed?',
      faq_a5: 'Because overstock quantities are limited and priced 40–70% below retail, all items are sold in store only on a first-come, first-served basis with no holds. We accept cash, credit cards, and debit cards.',
      faq_q6: 'Do you partner with local charities or commercial overstock suppliers?',
      faq_a6: 'Yes. We proudly donate thousands of household and hardware items to support Habitat for Humanity Peninsula & Greater Williamsburg ReStore and CHKD thrift stores, and our Suite 9 dock handles commercial pallet and truckload purchasing.',
      faq_q7: 'What is your return policy?',
      faq_a7_a: 'Returns accepted within 3 days of purchase (with receipt) ',
      faq_a7_hl: 'for powered items that do not function',
      faq_a7_b: '. All other sales are final, including items purchased from our bins.',
      faq_q8: 'Do you carry Amazon mystery boxes and big-box liquidation deals near Norge, Toano, and Hampton Roads?',
      faq_a8: 'Yes! Shoppers visit our Suite E showroom at 7521-E Richmond Rd in Norge / Williamsburg from Toano, Lightfoot, New Kent, Yorktown, and Newport News for sealed Amazon mystery boxes, $4–$1 treasure bins, and plug-in tested name-brand appliances, tools, LEGO sets, and home goods at 40–70% off retail.',
      faq_q9: 'How does Price Point Outlet compare to thrift stores in Williamsburg, VA?',
      faq_a9: 'If you love hunting for bargains at local thrift stores near Williamsburg, Norge, or Yorktown, you will feel right at home here—except instead of worn secondhand items, you get thrift-store prices (40–70% off retail plus $4, $3, $2, and $1 treasure bins) on unused big-box name-brand overstock, while we also donate thousands of items to local Habitat ReStore and CHKD thrift stores.',
      faq_q10: 'Do you sell wholesale liquidation pallets to resellers and other businesses?',
      faq_a10: 'Yes! Out of our warehouse and loading dock at 7521 Richmond Rd, Suite 9, we offer cash-and-carry wholesale liquidation pallets, Gaylord overstock boxes, and bulk reseller lots for small businesses, eBay/Whatnot sellers, and booth vendors across Hampton Roads and Richmond—with zero costly LTL shipping fees.',
      faq_a10_cta: 'Explore Wholesale Pallet Resales →',
      faq_gbp_badge: 'Google Maps Q&A',
      faq_ask_p: 'Have another question about our inventory or store hours?',
      faq_ask_cta: 'Send Us a Message →',

      // Meet Amanda Page
      am_name: 'Amanda Fekete',
      am_role: 'Owner & Founder · Price Point Outlet (DP Productions Inc.)',
      am_kicker: 'Woman-Owned Virginia Small Business · Williamsburg, VA',
      am_kicker_title: 'Woman-Owned Virginia Small Business',
      am_kicker_loc: 'Williamsburg, VA',
      am_h1: 'Hi, I’m Amanda!',
      am_p1: 'Several months before opening our storefront, I started buying liquidation pallets—partly for fun, and partly so I could learn how the distribution channels work. I’d list items on Facebook Marketplace and hold large weekend yard sales to move through inventory.',
      am_p2: 'The local response was incredible. My phone was constantly buzzing with messages—people asking what I had available, when the next sale was, and if I could hold items. I had dozens of pickups scheduled every week, my yard sales drew big crowds, and I loved getting to know so many neighbors along the way. People kept telling me the exact same thing:',
      am_quote: '“You really need your own storefront so we can come shop whenever we want!” · “Please message me the minute you unpack the next pallet—everything goes so fast!”',
      am_chat1_quote: '“You really need your own storefront so we can come shop whenever we want!”',
      am_chat2_quote: '“Please message me the minute you unpack the next pallet—everything goes so fast!”',
      am_p3: 'That’s when I realized there was real demand in our community for a permanent local place where people can hunt for deals regularly—not just wait on an occasional yard sale or race to grab a Marketplace listing before it’s gone.',
      am_p4: 'Stepping into a brick-and-mortar store also felt like coming home professionally. Earlier in my career, I spent 15 years in operations management with McDonald’s Corporation, working my way up from Assistant General Manager to General Manager. Over those years, I was fortunate to learn how to steward multi-million-dollar store budgets, open brand-new locations from the ground up, help turn struggling stores around, and build welcoming teams around four everyday habits: quality, service, cleanliness, and value. All of that experience gave me the foundation to build Price Point Outlet in a disciplined, organized, customer-first way.',
      am_p5: 'I hope you love shopping my store as much as I’ve loved building it for our community—and when you find a deal you love, please tell your friends and neighbors about us!',

      // Community Giving Page
      cm_kicker: 'Community Impact & Charitable Partnerships',
      cm_h1: 'Thousands of Products Donated to Support Local Retail Nonprofits.',
      cm_sub: 'We are deeply proud to partner with local charitable organizations—donating thousands of quality household, hardware, lighting, and family items directly to assist their retail store inventory while keeping good merchandise out of landfills.',
      cm_hab_tag: 'Peninsula & Greater Williamsburg',
      cm_hab_h: 'Habitat for Humanity Peninsula & Greater Williamsburg ReStore',
      cm_hab_p: 'Through an ongoing local donation partnership, Price Point Outlet donates thousands of home-improvement goods, lighting, small appliances, hardware, and household essentials to help stock local Habitat ReStore shelves—supporting affordable homebuilding for families right here in Greater Williamsburg and across the Peninsula.',
      cm_hab_foot: 'Proud Local ReStore Inventory Partner',
      cm_chkd_tag: 'Norfolk & Hampton Roads',
      cm_chkd_h: 'CHKD — Children’s Hospital of The King’s Daughters',
      cm_chkd_p: 'We have also proudly donated bulk retail products to support CHKD’s thrift store operations in Norfolk—helping stock charitable retail floors whose proceeds support pediatric care, equipment, and services for children across Coastal Virginia.',
      cm_chkd_foot: 'Supporting Pediatric Care Through Retail Giving',

      // Visit & Contact Us Page
      vs_h1: 'The Historic Candle Factory · Williamsburg, VA',
      vs_sub_a: 'Visit our public retail storefront in Suite E at ',
      vs_sub_addr: '7521-E Richmond Rd, Williamsburg, VA 23188',
      vs_sub_b: ' (James City County), with plenty of free on-site parking right out front.',
      vs_se_eyebrow: 'Walk-In Retail · 7521-E Richmond Rd',
      vs_se_tag: 'Suite E · Public Storefront',
      vs_se_d1: 'Thu – Sat',
      vs_se_t1: '10:00 AM – 6:00 PM',
      vs_se_d2: 'Sun',
      vs_se_t2: '10:00 AM – 5:00 PM',
      vs_sv_cta: 'Street View ↗',
      vs_se_sv_title: 'Open Suite E Storefront in Google Street View',
      vs_se_sv_alt: 'The Historic Candle Factory plaza showing Price Point Outlet Suite E storefront on Richmond Rd in Williamsburg, VA',
      vs_s9_eyebrow: 'Deliveries & Logistics · 7521 Richmond Rd, Suite 9',
      vs_s9_tag: 'Suite 9 · Warehouse Facility',
      vs_s9_appt: 'By Appointment Only',
      vs_s9_note_a: 'Scheduled commercial freight, ',
      vs_s9_note_pallet: 'wholesale pallet resales',
      vs_s9_note_mid: ', ',
      vs_s9_note_don: 'donation pickup',
      vs_s9_note_end: '.',
      vs_s9_sv_title: 'Open Suite 9 Warehouse & Loading Dock in Google Street View',
      vs_s9_sv_alt: 'Price Point Outlet Suite 9 warehouse facility and covered loading dock at 7521 Richmond Rd in Williamsburg, VA',
      vs_s9_behind: 'Behind',
      vs_spec_kicker: 'Holiday & Special Shopping Hours',
      vs_spec_kicker_festive: 'Holiday Shopping Hours',
      vs_spec_closed: 'Closed',
      vs_spec_closed_xmas: 'Closed · Merry Christmas!',
      vs_spec_tag_bonus: '🎁 Bonus Holiday Day',
      vs_spec_tag_xeve: '🎄 Christmas Eve',
      vs_spec_tag_xmas: '🎅 Christmas Day',
      vs_spec_tag_nyeve: '🥂 New Year’s Eve',
      vs_spec_tag_nyday: '✨ New Year’s Day',
      vs_spec_foot_pre26: '✨ Happy Holidays, Williamsburg! Regular hours (Thu–Sat 10a–6p · Sun 10a–5p) resume Sat, Dec 26.',
      vs_spec_foot_post25: '✨ Wishing our Williamsburg neighbors a joyful New Year!',
      vs_call_cta: 'Call (757) 504-4436',
      vs_msg_fb: 'Message Us on Facebook',
      vs_copy_addr: 'Copy Address',
      vs_copied_addr: 'Address Copied!',
      vs_maps: 'Open in Google Maps',
      vs_fb: 'Follow Us on Facebook',
      vs_rt_kicker: 'Google Live Traffic · Route Finder',
      vs_rt_h2: 'Plan Your Drive to Price Point Outlet',
      vs_rt_label: 'Step 1: Enter Where You Are Starting From',
      vs_rt_hint: 'Type your street address, town, or ZIP code in the box below (or click Use My Location for GPS), then click Check Time to see your live drive time, miles, and current traffic.',
      vs_rt_placeholder: 'Example: 401 W Duke of Gloucester St or 23185',
      vs_rt_gps: 'Use My Location',
      vs_rt_gps_locating: 'Locating…',
      vs_rt_calc: 'Check Time',
      vs_rt_from_prefix: 'Driving from',
      vs_rt_loading: 'Checking live Google traffic…',
      vs_rt_traffic_clear: 'Clear Traffic',
      vs_rt_traffic_mod: 'Moderate Traffic',
      vs_rt_traffic_heavy: 'Heavy Traffic',
      vs_rt_estimated: 'Estimated Drive',
      vs_rt_via_prefix: 'Fastest route via',
      vs_rt_min_unit: 'min',
      vs_rt_mi_unit: 'mi',
      vs_rt_get_dir: 'Step 2: Open Turn-by-Turn Directions',
      vs_rt_nav_hint: 'Pick your favorite map app below to start GPS directions straight to our front parking lot:',
      vs_rt_nav_gmaps: 'Google Maps ↗',
      vs_rt_nav_apple: 'Apple Maps ↗',
      vs_rt_nav_waze: 'Waze ↗',
      vs_rt_err_empty: 'Type your street address, town, or ZIP code first (or click Use My Location).',
      vs_rt_err_gps: 'Could not read your GPS location. Type your street address, town, or ZIP code instead.',
      vs_rt_err_route: 'Could not calculate driving time from that spot. Try a nearby town name or ZIP code.',
      vs_rt_my_gps_label: 'Your Current Location',
      vs_map_h2: 'Interactive Map',
      vs_map_iframe_title: 'Interactive Google Map for Price Point Outlet at 7521-E Richmond Rd, Williamsburg, VA 23188',
      vs_camp_9_dock_link: 'Open Dock Pin in Google Maps ↗',
      vs_camp_tip_h: 'Local Highway Landmark',
      vs_camp_tip_p: 'Located on US-60 (Richmond Rd) in Norge, minutes from I-64 Exit 231A (Norge / Croaker) and Exit 234 (Lightfoot). From Route 199 (Humelsine Pkwy), take the US-60 West / Lightfoot exit and head west (left) on Richmond Rd for 3.5 miles.',
      vs_contact_h2: 'Questions? Reach Out Anytime',
      vs_contact_p: 'Have a question about store hours, an item you spotted on our Hot Deals feed, or planning your first visit? Call our Suite E storefront during open hours, message us on Facebook, or click Send Us a Message below.',
      vs_contact_phone_lbl: 'Storefront Phone (Thu–Sun)',
      vs_contact_fb_lbl: 'Quick Item & Deal Questions',
      vs_msg_open_kicker: 'Email Our Store Team',
      vs_msg_open_btn: 'Send Us a Message',
      vs_msg_name_lbl: 'Your Name',
      vs_msg_name_ph: 'First and last name',
      vs_msg_email_lbl: 'Your Email Address',
      vs_msg_email_ph: 'you@example.com',
      vs_msg_body_lbl: 'Your Message',
      vs_msg_body_ph: 'Type your question or message here...',
      vs_msg_send_btn: 'Send Message',
      vs_msg_sending: 'Sending…',
      vs_msg_sent_ok: 'Message sent! Thank you—our team will reply to your email soon.',
      vs_msg_activate_note: 'One-time inbox setup sent to store Gmail—click Activate Form in Gmail to enable live messages.',
      vs_msg_err_fields: 'Please fill in your name, email address, and message.',
      vs_msg_err_send: 'Could not send your message right now. Please try again in a moment.',
      vs_b2b_h: 'Company & Supplier Profile',
      vs_b2b_p: 'For wholesale liquidation pallet inquiries, university and government agency procurement (Virginia eVA & Federal GPC), Suite 9 carrier scheduling, charitable donations, or vendor verification:',
      vs_cap_btn: 'Download 1-Page Capability Statement (PDF)',
      vs_dt_ent: 'Legal Entity',
      vs_dd_ent: 'DP Productions Inc. (VA SCC #08204760 · Est. 2017)',
      vs_dt_dba: 'Trade Name (DBA)',
      vs_dd_dba: 'Price Point Outlet (VA SCC DBA #2508198962402)',
      vs_dt_own: 'Owner & Founder',
      vs_dd_own: 'Amanda Fekete',
      vs_dt_cls: 'Classification',
      vs_dd_cls: 'Virginia Woman-Owned Small Business',
      vs_dt_eva: 'Virginia eVA ID',
      vs_dd_eva: 'SUP379054 · VLIN VA10143610 (SPCC Ready)',
      vs_dt_uei: 'Federal SAM.gov UEI',
      vs_dd_uei: 'T1ZUJUZ99LW8 (GPC Ready)',
      vs_dt_jur: 'Jurisdiction & License',
      vs_dd_jur: 'James City County, VA · BPOL #908277',
      vs_dt_tax: 'Tax & W-9 Docs',
      vs_dd_tax: 'W-9 Upon Request · VA Form ST-10 & ST-12 Ready',
      vs_dt_fac: 'Facilities',
      vs_dd_fac: '7521-E (Storefront) · 7521 Suite 9 (Warehouse)',
      vs_dt_naics: 'NAICS & NIGP Codes',
      vs_dd_naics: 'NAICS 455219 · 459999 · 423990 | NIGP 57800 (+37)',

      // Job Opportunities Page
      jb_kicker: 'Careers & Team Roles · Williamsburg, VA',
      jb_h1: 'Job Opportunities',
      jb_sub: 'Explore the storefront, warehouse inspection, and digital marketing roles that support Price Point Outlet across Suite E and Suite 9 in Williamsburg—bringing Greater Williamsburg 40–70% off big-box retail every day.',
      jb_status_h: 'Current Status: No Open Positions at This Time',
      jb_status_p: 'There are currently no openings for any of the positions below. Explore our role descriptions to see what we look for as our Williamsburg store grows, or send your resume for future consideration.',
      jb_status_pill: 'No Current Openings',
      jb_sec_kicker: 'Storefront, Warehouse & Digital Operations',
      jb_sec_h2: 'Team Roles & Departments',
      jb_sec_note: '7521-E Richmond Rd (Retail) & 7521 Richmond Rd, Suite 9 (Warehouse) · Williamsburg, VA',
      jb_closed_badge: 'No Current Openings',
      jb_r1_dept: 'Suite E Storefront · Thu–Sun Shifts',
      jb_r1_title: 'Retail Associate',
      jb_r1_desc: 'Welcomes shoppers onto our showroom floor, assists customers browsing name-brand shelves and treasure-hunt discount bins, and keeps checkout fast, friendly, and organized.',
      jb_r1_b1: 'Provide warm customer service and accurate point-of-sale checkout.',
      jb_r1_b2: 'Restock showroom displays and refresh $4–$1 discount bins throughout open hours.',
      jb_r1_b3: 'Maintain clean, tidy aisles and clear everyday outlet price tags.',
      jb_r1_type: 'Part-Time / Full-Time',
      jb_r2_dept: 'Suite 9 Warehouse · Mon–Wed Intake',
      jb_r2_title: 'Warehouse & Logistics',
      jb_r2_desc: 'Handles commercial pallet receiving, unboxes big-box overstock shipments, tests appliances and electronics, and stages verified merchandise for Thursday opening.',
      jb_r2_b1: 'Unload commercial freight and Gaylord pallets safely using pallet jacks.',
      jb_r2_b2: 'Inspect, plug-in test, and verify item quality against big-box retail values.',
      jb_r2_b3: 'Sort, price-tag, and organize inventory transfers between Suite 9 and Suite E.',
      jb_r2_type: 'Part-Time / Flexible',
      jb_r3_dept: 'Suite E & Digital · Hybrid Schedule',
      jb_r3_title: 'Marketing and Online Presence',
      jb_r3_desc: 'Showcases fresh showroom arrivals online, photographs featured deals with retail price comparisons, and grows community engagement across local social channels.',
      jb_r3_b1: 'Photograph newly stocked brand-name finds and weekly showroom highlights.',
      jb_r3_b2: 'Publish daily Facebook deal posts that power our live online showroom feed.',
      jb_r3_b3: 'Share store announcements, bin restocks, and local charitable partnerships.',
      jb_r3_type: 'Part-Time / Hybrid',
      jb_fut_kicker: 'Future Openings',
      jb_fut_h2: 'Keep Your Resume on File for Future Openings',
      jb_fut_p: 'Even though there are currently no openings, we always welcome introductions from dependable, customer-focused neighbors in Greater Williamsburg. Send a short note and resume with your preferred role in the subject line so we have your information on file when an opening becomes available.',
      jb_eoe: 'DP Productions Inc. DBA Price Point Outlet is an Equal Opportunity Employer in James City County, Virginia.',
      jb_fut_cta: 'Email Resume for Future File',

      // Customer Reviews Page
      rv_h1: 'What Our Customers Say About Us',
      rv_sub: "If you've never been here, then seeing is believing! And if you've already been here, then you already know! So if you already know the value and variety we provide to our community, please share an honest review about our deals or your experience. Please and Thank You!",
      rv_btn_google: 'Review Us on Google ↗',
      rv_btn_fb: 'Review Us on Facebook ↗',
      rv_btn_yelp: 'Review Us on Yelp ↗',
      rv_seal_sub: '4★ & 5★ Verified Customer Reviews',
      rv_feed_sr: 'Verified 4 and 5 Star Reviews',
      rv_syncing: 'Loading verified 4★ & 5★ customer reviews...',
      rv_flt_all: 'All 4★ & 5★ Reviews',
      rv_flt_fb: 'Facebook',
      rv_flt_gg: 'Google',
      rv_srt_new: 'Sort: Newest First',
      rv_srt_old: 'Sort: Oldest First',
      rv_recommends: 'Recommends',
      rv_verified_fb: 'Verified Facebook Shopper',
      rv_verified_gg: 'Verified Google Reviewer',
      rv_view_src: 'View Review ↗',
      rv_load_more: 'Show More Reviews',
      rv_gg_empty_h: 'Share Your Experience on Google Maps',
      rv_gg_empty_p: 'Visited our Suite E showroom in Williamsburg? Leave us a Google review to help local deal-hunters discover Price Point Outlet!',
      rv_gg_empty_cta: 'Open Price Point Outlet on Google Maps ↗',
      rv_stage_aww: 'AWWW!',
      rv_stage_thanks: 'Thank you, {name}!',
      rv_stage_sr: 'Animated Price Point Outlet mascot slipping on black reading glasses to read customer reviews, sharing owner replies, and blowing thank-you hearts',
      rv_stage_reply_from: 'Amanda Fekete · Owner Response',
      rv_owner_reply_lbl: 'Response from Amanda Fekete, Owner',
      rv_verified_pill_lbl: 'Verified Google & Facebook Ratings',

      // Wholesale Pallet Resales Page
      wp_h1: 'Wholesale Liquidation Pallets & Bulk Reseller Lots in Coastal Virginia',
      wp_sub: 'Skip hundreds in LTL freight bills and sight-unseen out-of-state brokers. Source big-box overstock pallets, Gaylord mystery boxes, and high-margin reseller lots straight from our covered loading dock at 7521 Richmond Rd, Suite 9—minutes off I-64 between Richmond and Hampton Roads.',
      wp_v1_tag: 'Online & Live Sellers',
      wp_v1_h: 'eBay, Whatnot & Marketplace Resellers',
      wp_v1_p: 'High-piece-count general merchandise, consumer electronics, tools, toys, and Amazon mystery lots curated for strong per-item resale margins.',
      wp_v1_b1: 'Ideal for live auction streams, individual SKU listings, and local Facebook flips.',
      wp_v1_b2: 'Single-pallet and Gaylord box options so you can scale inventory at your own pace.',
      wp_v1_b3: 'Recognizable national retail brands shoppers actively search for online.',
      wp_v2_tag: 'Brick-and-Mortar & Booths',
      wp_v2_h: 'Bin Stores, Flea Markets & Small Retailers',
      wp_v2_p: 'Fast-turning household essentials, kitchenware, small appliances, bedding, and seasonal goods available by single pallet or multi-pallet lot—no full-truckload requirement.',
      wp_v2_b1: 'Built for weekly bin restocks, discount storefronts, vendor malls, and flea markets.',
      wp_v2_b2: 'Mix-and-match multiple categories in one pickup without semi-truck minimums.',
      wp_v2_b3: 'Consistent weekly truckload rotation to keep repeat local shoppers coming back.',
      wp_cat_kicker: 'Rotating Big-Box Overstock Categories',
      wp_cat_h2: 'What Types of Wholesale Pallets We Stock',
      wp_cat_sub: 'Pallet assortments rotate weekly as new commercial truckloads arrive at our Suite 9 warehouse:',
      wp_c1_h: 'General Merchandise & Mixed Gaylords',
      wp_c1_p: 'High-unit-count retail overstock & shelf-pull Gaylord boxes ideal for bin stores, yard-sale flippers, and Whatnot auctions.',
      wp_c2_h: 'Kitchen & Small Home Appliances',
      wp_c2_p: 'Name-brand countertop appliances, cookware, vacuums, and floor-care pallets.',
      wp_c3_h: 'Tools, Hardware & Home Improvement',
      wp_c3_p: 'Power tools, hand tools, lighting fixtures, plumbing/electrical hardware, and garage storage.',
      wp_c4_h: 'Toys, LEGO, Baby & Seasonal Goods',
      wp_c4_p: 'Family giftables, branded toys, baby gear, patio/garden, and holiday decor lots.',
      wp_c5_h: 'Home Decor, Bedding, Bath & Essentials',
      wp_c5_p: 'Textiles, accent furniture, organization, personal care, and everyday household consumables.',
      wp_form_h2: 'Request Current Pallet Inventory & Schedule Pickup',
      wp_form_p: 'Tell us what categories or pallet count you are looking for. We will reply with current pallet availability, pricing tiers, and dock pickup times.',
      wp_f_name_lbl: 'Your Name',
      wp_f_name_ph: 'First and last name',
      wp_f_biz_lbl: 'Business, School, Agency, or Reseller Channel (Optional)',
      wp_f_biz_ph: 'Example: RVA Flea Booth, Whatnot Seller, University / Agency Buyer',
      wp_f_email_lbl: 'Email Address',
      wp_f_email_ph: 'you@business.com',
      wp_f_phone_lbl: 'Phone Number',
      wp_f_phone_ph: '(757) 555-0199',
      wp_f_msg_lbl: 'Pallet Categories & Approximate Quantity',
      wp_f_msg_ph: 'Example: Looking for 1–3 general merchandise or appliance pallets this week (VA Form ST-10 / ST-12, eVA SPCC, or paying 7% VA tax)...',
      wp_f_btn: 'Send Wholesale Pallet Inquiry',
      wp_f_ok: 'Wholesale inquiry sent! Our Suite 9 team will follow up with current pallet availability soon.',
      wp_dock_h2: 'Local Pickup Between Hampton Roads & Richmond',
      wp_dock_p: 'Located at The Historic Candle Factory, 7521 Richmond Rd, Suite 9, Williamsburg, VA 23188—minutes from I-64 Exit 231A (Norge / Croaker), Exit 234 (Lightfoot), and Route 199.',
      wp_dock_b1: 'Self-Load Dock Pickup (By Appointment): We roll pallets out to the covered dock (dock plate & pallet jack available); buyers handle vehicle loading from there.',
      wp_dock_b2: 'Sales Tax & Exemptions: Tax-exempt with signed VA Form ST-10 (resale) or Form ST-12 (government/campus); standard 7% VA sales tax without a permit.',
      wp_dock_b3: 'Exact Dock Pin: 37°22\'17.4"N 76°46\'36.4"W (behind HoneyButter\'s & Pizza Hut).',
      wp_dock_b4: 'Verified Merchant Supplier: DP Productions Inc. DBA Price Point Outlet (eVA SUP379054 · SAM.gov UEI T1ZUJUZ99LW8 · CAGE 293G3 · NAICS 455219 / 423990).',
      wp_gov_kicker: 'Universities, Schools & Government Agencies',
      wp_gov_h2: 'Virginia eVA, Campus SPCC & Federal GPC Procurement Desk',
      wp_gov_p: 'Stretch university, K-12 school, municipal, and agency budgets 40%–70% further with immediate Peninsula pickup. We supply brand-name breakroom appliances, dorm and office furniture, shelving, storage totes, janitorial supplies, tools, and bulk merchandise lots across our Suite E showroom and Suite 9 loading dock.',
      wp_gov_b1: 'Walk-in tax-exempt checkout at Suite E (Thu–Sun) or scheduled commercial loading-dock pickup at Suite 9.',
      wp_gov_b2: 'Commonwealth Visa SPCC & Federal GPC charge cards (micro-purchases up to $10,000), eVA Purchase Orders, and ACH accepted.',
      wp_gov_b3: 'Itemized POS receipts, formal departmental quotes, and Virginia Form ST-12 sales-tax exemption processing.',
      wp_gov_pdf_btn: 'Download 1-Page Capability Statement (PDF)',
      wp_gov_quote_btn: 'Request Institutional Quote or Pickup',
      wp_gov_panel_kicker: 'Active Government & Campus Vendor Identifiers',
      wp_gov_c1_lbl: 'Virginia eVA Vendor ID',
      wp_gov_c1_val: 'SUP379054',
      wp_gov_c1_sub: 'VLIN: VA10143610 · Electronic Orders & Visa SPCC',
      wp_gov_c2_lbl: 'Federal SAM.gov UEI',
      wp_gov_c2_val: 'T1ZUJUZ99LW8',
      wp_gov_c2_sub: 'Active · CAGE 293G3 · Federal GPC Ready (≤ $10,000)',
      wp_gov_c3_lbl: 'NAICS & eVA NIGP Codes',
      wp_gov_c3_val: '455219 · 459999 · 423990',
      wp_gov_c3_sub: 'Primary NIGP 57800 + 37 Institutional Supply Classes',
      wp_gov_c4_lbl: 'Corporate Entity & Tax Status',
      wp_gov_c4_val: 'DP Productions Inc.',
      wp_gov_c4_sub: 'VA Woman-Owned · SCC #08204760 · Form ST-12 Ready',
      wp_faq_h2: 'Wholesale Pallet Resales FAQ',
      wp_faq_q1: 'Do I need a resale certificate or Virginia Form ST-10 to buy a pallet?',
      wp_faq_a1: 'No—both registered businesses and individual resellers are welcome. Buyers who provide a signed Virginia Form ST-10 (or out-of-state Form ST-14) purchase sales-tax exempt, while buyers without a resale certificate simply pay standard 7% Virginia sales tax.',
      wp_faq_q2: 'Can I buy a single pallet without a full-truckload minimum?',
      wp_faq_a2: 'Yes. You do not need to buy a full semi-truckload. We work with eBay, Whatnot, and Facebook Marketplace sellers, flea-market booth vendors, and independent discount stores purchasing single pallets or multi-pallet lots—with zero out-of-state LTL freight charges.',
      wp_faq_q3: 'How does Suite 9 loading-dock pickup work, and do you load my vehicle?',
      wp_faq_a3: 'Pickups are scheduled by appointment at our covered loading dock at 7521 Richmond Rd, Suite 9, Williamsburg, VA 23188. We roll your pallets out onto the dock and can provide a dock plate and pallet jack for your use, and loading is strictly self-service from there—we do not assist with loading vehicles. Many buyers back up to the dock and hand-move items into their vehicle, or roll pallets directly onto a box truck or trailer.',
      wp_faq_q4: 'Are pallets sold as-is, and how do I check this week\'s availability?',
      wp_faq_a4: 'All wholesale liquidation pallets and Gaylord lots are sold as-is, final sale. Because pallet inventory rotates with every incoming truckload, submit the Wholesale Pallet Inquiry form above or call (757) 504-4436 for this week\'s available categories, flat per-pallet pricing, and pickup windows.',
      wp_faq_q5: 'Do you accept Virginia eVA orders, university/state Visa SPCC charge cards, and Form ST-12 tax-exempt purchases?',
      wp_faq_a5: 'Yes. DP Productions Inc. DBA Price Point Outlet is an active registered Commonwealth of Virginia eVA vendor (eVA ID: SUP379054, VLIN: VA10143610) with Federal SAM.gov UEI T1ZUJUZ99LW8. We accept Virginia Visa SPCC and Federal GPC charge cards for micro-purchases up to $10,000, eVA Purchase Orders, and Virginia Form ST-12 government and university sales-tax exemptions across both our Suite E showroom and Suite 9 loading dock.'
    },
    es: {
      nav_showroom: 'Ofertas del Día',
      nav_showroom_1: 'OFERTAS',
      nav_showroom_2: 'DEL DÍA',
      nav_how: '¡Así Es Como Lo Hacemos!',
      nav_how_1: '¡ASÍ ES COMO',
      nav_how_2: 'LO HACEMOS!',
      nav_wholesale: 'Paletas al por Mayor',
      nav_wholesale_1: 'PALETAS AL',
      nav_wholesale_2: 'POR MAYOR',
      nav_amanda: 'Conoce a la Dueña: Amanda Fekete',
      nav_amanda_1: 'CONOCE A LA DUEÑA',
      nav_amanda_2: 'AMANDA FEKETE',
      nav_reviews: 'Lo Que Dicen Nuestros Clientes',
      nav_reviews_1: 'LO QUE DICEN',
      nav_reviews_2: 'NUESTROS CLIENTES',
      nav_community: 'Misión Solidaria de Price Point',
      nav_community_1: 'MISIÓN SOLIDARIA',
      nav_community_2: 'DE PRICE POINT',
      nav_jobs: 'Oportunidades de Empleo',
      nav_jobs_1: 'OPORTUNIDADES',
      nav_jobs_2: 'DE EMPLEO',
      nav_visit: 'Visítanos y Contacto',
      nav_visit_1: 'VISÍTANOS Y',
      nav_visit_2: 'CONTACTO',
      hdr_loc_kicker: 'Cómo Llegar y Contacto →',
      hdr_address: '7521-E Richmond Rd · Williamsburg, VA',
      hdr_hours_kicker: 'Horario Tienda Suite E',
      hdr_hours_full: 'Jue–Sáb 10a – 6p · Dom 10a – 5p',
      hdr_open_now: 'Abierto Ahora · Suite E',
      hdr_intake: 'Cerrado Lun–Mié · Horario Suite E',
      hdr_special_open: 'Abierto Hoy · Horario Especial',
      hdr_special_hours: 'Horario Especial Hoy',
      hdr_holiday_closed: 'Cerrado Hoy · Horario Festivo',
      hdr_temp_closed: 'Cerrado Temporalmente · Suite E',
      hdr_today_prefix: 'Hoy',

      ftr_blurb: 'Tienda de liquidación de marcas propiedad de mujer en Williamsburg, VA—cada producto inspeccionado y con precios entre 40% y 70% bajo el valor minorista todos los días.',
      ftr_explore: 'Explorar Páginas',
      ftr_storefront: 'Tienda Suite E',
      ftr_hours: 'Jue–Sáb: 10:00 AM – 6:00 PM · Dom: 10:00 AM – 5:00 PM',
      ftr_intake: 'Lun–Mié: Cerrado al público (Recepción en almacén Suite 9)',
      ftr_copy_l: '© 2026 DP Productions Inc. DBA Price Point Outlet · Williamsburg, VA 23188',
      ftr_copy_r: 'Pequeña Empresa Propiedad de Mujer en Virginia · Amanda Fekete, Dueña',
      ftr_alt_lang: 'English: View this page in English',
      ftr_portal: 'Portal de Empleados',
      ftr_fb: 'Facebook ↗',
      ftr_gmaps: 'Google Maps ↗',
      ftr_yelp: 'Yelp ↗',

      sr_h1_a: 'Grandes Marcas y Artículos Esenciales entre ',
      sr_h1_hl: '40% y 70% Bajo',
      sr_h1_b: ' el Precio Minorista. Surtido Diario.',
      dept_1_h: 'Cocina y Electrodomésticos',
      dept_2_h: 'Esenciales del Hogar',
      dept_3_h: 'Hogar, Cama y Decoración',
      dept_4_h: 'Juguetes, LEGO y Bebé',
      dept_5_h: 'Herramientas y Ferretería',
      dept_6_h: 'Electrónica y Tecnología',
      dept_7_h: 'Salud y Cuidado Personal',
      dept_8_h: 'Patio, Jardín y Temporada',
      dept_9_h: 'Productos para Mascotas',
      dept_10_h: 'Contenedores de Descuento',
      dept_11_h: 'Cajas Misteriosas de Amazon',
      sr_feed_kicker: 'En Vivo Desde Suite E · Surtido Diario',
      sr_feed_h2: 'Descuentos y Productos Exclusivos',
      sr_feed_sub: 'Haga clic en cualquier producto para ver la publicación en Facebook, fotos y disponibilidad en tienda.',
      sr_syncing: 'Sincronizando ofertas recientes desde Facebook...',
      sr_empty: 'No hay ofertas que coincidan con ese filtro de precio.',
      sr_portals_h2: 'Conozca Nuestra Tienda y Comunidad',
      flt_all: '¡Ofertas Destacadas!',
      flt_u40: 'Menos de $40',
      flt_o40: '$40+',
      srt_new: 'Orden: Más Recientes',
      srt_low: 'Precio: Menor a Mayor',
      srt_high: 'Precio: Mayor a Menor',
      time_just_now: 'Justo ahora',
      card_posted: 'Precio Publicado',
      card_sold: 'VENDIDO',
      card_prev_photo: 'Foto anterior',
      card_next_photo: 'Foto siguiente',
      card_open_fb: 'Abrir oferta en Facebook',
      card_foot_l1: 'Solo compra en tienda.',
      card_foot_l2: 'Cantidades limitadas. Sin apartados.',
      card_foot_l3_a: '¡Los productos vuelan, así que ',
      card_foot_link: 'visítenos',
      card_foot_l3_b: ' pronto!',
      prt_1_tag: 'Nuestro Proceso',
      prt_1_h: 'Así Trabajamos →',
      prt_1_p: 'Excedentes de grandes tiendas, cada producto inspeccionado, ofertas increíbles en contenedores de descuento y precios 40%–70% más bajos todos los días.',
      prt_2_tag: 'Dueña y Fundadora',
      prt_2_h: '“¡Hola, soy Amanda!” →',
      prt_2_p: 'Cómo nuestros vecinos y 15 años de liderazgo operativo dieron vida a esta tienda.',
      prt_3_h: 'Miles de Productos Donados →',
      prt_3_p: 'Nuestras alianzas de donación apoyando el inventario de Habitat PGW ReStore y CHKD.',
      prt_4_tag: 'Suite 9 · Lotes y Reventa',
      prt_4_h: 'Paletas al por Mayor →',
      prt_4_p: 'Paletas de liquidación al por mayor, cajas Gaylord y lotes para revendedores en nuestro muelle Suite 9—sin costos de flete LTL.',
      hm_photos_kicker: 'Dentro de Suite E · Williamsburg, VA',
      hm_photos_h2: 'Nuestra Sala de Ventas',
      hm_photos_sub: 'Un vistazo a nuestra tienda Suite E en The Historic Candle Factory—estantes de marcas, cocina, LEGO y juguetes, y contenedores del tesoro surtidos cada semana.',
      hm_photos_cta: 'Ver Más Fotos en Google Maps ↗',

      how_h1: 'Así Es Como Lo Hacemos',
      how_s1_h: 'Compramos Excedentes de Inventario',
      how_s1_p_a: 'Adquirimos ',
      how_s1_p_hl: 'grandes cantidades',
      how_s1_p_b: ' de tiendas de grandes superficies en diversas condiciones.',
      how_s1_pause: 'Pausar',
      how_s1_replay: 'Repetir',
      how_s1_box_l1: 'LIQUIDACIÓN DE',
      how_s1_box_l2: 'EXCEDENTES',
      how_s1_svg_alt: 'Mascota de Price Point Outlet sacando una tarima de Liquidación de Excedentes de un camión sobre su moneda de dólar mientras suda, luego girando hacia la cámara sonriendo y secándose la frente.',
      how_s2_h_hl: 'Cada Producto',
      how_s2_h_b: ' Es Inspeccionado',
      how_s2_p: 'Todos los productos son revisados y valorados frente a los precios de las grandes tiendas.',
      how_s2_tested: '✓ Motor y Encendido Verificados',
      how_s2_wm_title: 'Batidora KitchenAid Artisan 5 Qt',
      how_s2_wm_retail: 'Precio en Gran Tienda',
      how_s2_wm_cart: 'Agregar al carrito',
      how_s2_svg_alt: 'Mesa de inspección fotorrealista donde la mascota animada de Price Point Outlet saca una batidora roja de su caja, la conecta para verificar que funciona y se sorprende al ver el precio de $325 en Walmart.',
      how_s3_h_hl: 'Ofertas Increíbles',
      how_s3_h_b: ' en Nuestros Contenedores de Descuento',
      how_s3_p: '¡Busque tesoros escondidos a precios ridículos!',
      how_s4_every: 'TODO A',
      how_s4_svg_alt: 'Mascota de Price Point Outlet recorriendo cuatro contenedores elevados gris claro de 6x3 pies etiquetados Todo a $4, $3, $2 y $1, sorprendiéndose por los precios y llenando con entusiasmo una gran bolsa azul.',
      how_s4_h_a: 'Bajos Costos Operativos Significan ',
      how_s4_h_hl: 'Grandes Ahorros',
      how_s4_p: 'Mantenemos todo simple para que los precios sigan bajos.',
      how_s5_beam: 'OVERHEAD',
      how_s5_svg_alt: 'Vista del cliente en caja con una batidora KitchenAid a $195 mientras una viga OVERHEAD pasa bajo hacia la izquierda; la mascota se agacha con calma, hace una seña con una mano y el cliente retira un billete de $20.',
      how_s5_h_a: 'El ',
      how_s5_h_hl: 'Precio Más Bajo',
      how_s5_h_b: ' Es Nuestra Meta',
      how_s5_p: '¡Todo con precios entre 40% y 70% por debajo del valor minorista todos los días!',
      how_s3_tag_kicker: '40–70% BAJO RETAIL',
      how_s3_tag_l1: '¡PRECIOS',
      how_s3_tag_l2: 'INSUPERABLES!',
      how_s3_svg_alt: 'Primer plano de la caja KitchenAid Artisan mientras la mascota coloca una etiqueta brillante de ¡PRECIOS INSUPERABLES! con una etiquetadora real, alejándose luego hacia la mascota asintiendo y guiñando un ojo.',
      how_cta: 'Descubre nuestros Descuentos y Productos Exclusivos →',
      faq_kicker: 'Guía Para Compradores en Williamsburg',
      faq_h2: 'Preguntas Frecuentes',
      faq_q1: '¿Qué tipo de tienda es Price Point Outlet en Williamsburg, VA?',
      faq_a1: 'Price Point Outlet (DP Productions Inc.) es una tienda outlet de liquidación y contenedores de descuento propiedad de mujer en 7521-E Richmond Rd, Suite E, Williamsburg, VA 23188—atendiendo a Williamsburg, Norge, Lightfoot, Toano, Yorktown, Newport News y Hampton Roads con marcas reconocidas entre 40% y 70% bajo el precio minorista todos los días.',
      faq_q2: '¿Prueban los electrodomésticos, herramientas y electrónica antes de venderlos?',
      faq_a2: 'Sí. Antes de pasar a nuestra sala de ventas en Suite E, nuestro equipo revisa y prueba en tienda los electrodomésticos, herramientas y artículos electrónicos en nuestro almacén Suite 9.',
      faq_q3: '¿Cómo funcionan los contenedores del tesoro de $4 a $1?',
      faq_a3: 'Además de nuestros estantes organizados en 19 departamentos, nuestros contenedores de descuento ofrecen artículos para el hogar, juguetes y accesorios a precios fijos de $4, $3, $2 y $1.',
      faq_q4: '¿Cuál es el horario de tienda y cuándo llega mercancía nueva?',
      faq_a4: 'Abrimos en Suite E de jueves a sábado de 10:00 AM a 6:00 PM y domingos de 10:00 AM a 5:00 PM. Cerramos de lunes a miércoles para recibir, revisar y surtir nuevos camiones en Suite 9.',
      faq_q5: '¿Pueden apartar productos publicados en Ofertas del Día?',
      faq_a5: 'Debido a las cantidades limitadas de liquidación, todas las ventas son únicamente en tienda por orden de llegada y sin apartados. Aceptamos efectivo y tarjetas de crédito o débito.',
      faq_q6: '¿Colaboran con organizaciones benéficas locales o proveedores mayoristas?',
      faq_a6: 'Sí. Donamos miles de artículos para apoyar las tiendas de Habitat for Humanity Peninsula & Greater Williamsburg ReStore y CHKD, y recibimos carga comercial por tarima o camión en nuestro muelle Suite 9.',
      faq_q7: '¿Cuál es su política de devoluciones?',
      faq_a7_a: 'Se aceptan devoluciones dentro de los 3 días posteriores a la compra (con recibo) ',
      faq_a7_hl: 'para productos eléctricos que no funcionen',
      faq_a7_b: '. Todas las demás ventas son finales, incluidos los productos comprados en nuestros contenedores.',
      faq_q8: '¿Tienen cajas misteriosas de Amazon y ofertas de liquidación cerca de Norge, Toano y Hampton Roads?',
      faq_a8: '¡Sí! Clientes de Williamsburg, Norge, Toano, Lightfoot, New Kent, Yorktown y Newport News visitan nuestra tienda Suite E en 7521-E Richmond Rd por cajas misteriosas selladas de Amazon, contenedores de $4 a $1 y electrodomésticos, herramientas, sets LEGO y artículos del hogar probados en tienda entre 40% y 70% bajo retail.',
      faq_q9: '¿Cómo se compara Price Point Outlet con las tiendas de segunda mano (thrift stores) en Williamsburg, VA?',
      faq_a9: 'Si le encanta buscar gangas en tiendas de segunda mano cerca de Williamsburg, Norge o Yorktown, aquí encontrará precios de tienda de segunda (40% a 70% bajo retail y contenedores de $4, $3, $2 y $1) pero en mercancía nueva de excedentes de grandes marcas, además de nuestras donaciones a Habitat ReStore y CHKD.',
      faq_q10: '¿Venden paletas de liquidación al por mayor para revendedores y otros negocios?',
      faq_a10: '¡Sí! Desde nuestro almacén y muelle de carga en 7521 Richmond Rd, Suite 9 vendemos paletas de liquidación al por mayor, cajas Gaylord y lotes para pequeños negocios, vendedores de eBay/Whatnot/Marketplace y puestos de mercado en Hampton Roads y Richmond sin costosos cargos de envío LTL.',
      faq_a10_cta: 'Ver Paletas de Liquidación al por Mayor →',
      faq_gbp_badge: 'Preguntas en Google Maps',
      faq_ask_p: '¿Tiene otra pregunta sobre nuestro inventario u horarios?',
      faq_ask_cta: 'Envíenos un Mensaje →',

      am_name: 'Amanda Fekete',
      am_role: 'Dueña y Fundadora · Price Point Outlet (DP Productions Inc.)',
      am_kicker: 'Pequeña Empresa Propiedad de Mujer en Virginia · Williamsburg, VA',
      am_kicker_title: 'Pequeña Empresa Propiedad de Mujer en Virginia',
      am_kicker_loc: 'Williamsburg, VA',
      am_h1: '¡Hola, soy Amanda!',
      am_p1: 'Varios meses antes de abrir nuestra tienda, comencé a comprar tarimas de liquidación—en parte por diversión y en parte para aprender cómo funcionan los canales de distribución—publicando artículos en Facebook Marketplace y organizando grandes ventas de patio los fines de semana.',
      am_p2: 'La respuesta local fue increíble. Mi teléfono sonaba constantemente con mensajes preguntando qué tenía disponible y cuándo sería la próxima venta. Programaba docenas de entregas cada semana y me encantó conocer a tantos vecinos. Todos me decían lo mismo:',
      am_quote: '“¡De verdad necesitas abrir tu propia tienda para que podamos venir a comprar cuando queramos!” · “¡Por favor avísame apenas desempaques la próxima paleta—todo vuela rapidísimo!”',
      am_chat1_quote: '“¡De verdad necesitas abrir tu propia tienda para que podamos venir a comprar cuando queramos!”',
      am_chat2_quote: '“¡Por favor avísame apenas desempaques la próxima paleta—todo vuela rapidísimo!”',
      am_p3: 'Ahí comprendí que nuestra comunidad necesitaba un lugar local permanente donde buscar ofertas con regularidad—sin tener que esperar a una venta de patio ocasional ni correr para alcanzar una publicación en Marketplace antes de que volara.',
      am_p4: 'Abrir una tienda física también se sintió muy natural gracias a mi trayectoria: trabajé durante 15 años en gerencia de operaciones en McDonald’s Corporation, creciendo desde Subgerente General hasta Gerente General. Durante esos años tuve el privilegio de administrar presupuestos multimillonarios, abrir nuevas sucursales desde cero, liderar recuperaciones operativas y formar equipos guiados por cuatro hábitos diarios: calidad, servicio, limpieza y valor. Toda esa experiencia me dio la base para construir Price Point Outlet con orden y enfoque en el cliente.',
      am_p5: '¡Espero que disfruten comprar en mi tienda tanto como yo he disfrutado construirla para nuestra comunidad—y cuando encuentren una gran oferta, por favor cuéntenles a sus amigos y vecinos!',

      cm_kicker: 'Impacto Comunitario y Alianzas Solidarias',
      cm_h1: 'Miles de Productos Donados a Tiendas Benéficas Locales.',
      cm_sub: 'Nos enorgullece profundamente colaborar con organizaciones locales sin fines de lucro—donando miles de artículos para el hogar, ferretería, iluminación y familia para fortalecer el inventario de sus tiendas y evitar residuos.',
      cm_hab_tag: 'Península y Greater Williamsburg',
      cm_hab_h: 'Habitat for Humanity Peninsula & Greater Williamsburg ReStore',
      cm_hab_p: 'Mediante una alianza continua de donación, Price Point Outlet entrega miles de artículos de mejora del hogar, iluminación, pequeños electrodomésticos y ferretería para surtir las tiendas locales ReStore y apoyar programas de vivienda accesible en nuestra región.',
      cm_hab_foot: 'Aliado Local de Inventario para ReStore',
      cm_chkd_tag: 'Norfolk y Hampton Roads',
      cm_chkd_h: 'CHKD — Children’s Hospital of The King’s Daughters',
      cm_chkd_p: 'También hemos donado lotes de mercancía para apoyar las tiendas benéficas de CHKD en Norfolk—ayudando a financiar atención y servicios pediátricos para niños y familias de Virginia.',
      cm_chkd_foot: 'Apoyando la Salud Pediátrica Mediante Donaciones',

      vs_h1: 'The Historic Candle Factory · Williamsburg, VA',
      vs_sub_a: 'Visite nuestra tienda al público en Suite E en ',
      vs_sub_addr: '7521-E Richmond Rd, Williamsburg, VA 23188',
      vs_sub_b: ' (Condado de James City), con estacionamiento gratuito al frente.',
      vs_se_eyebrow: 'Tienda al Público · 7521-E Richmond Rd',
      vs_se_tag: 'Suite E · Tienda al Público',
      vs_se_d1: 'Jue – Sáb',
      vs_se_t1: '10:00 AM – 6:00 PM',
      vs_se_d2: 'Dom',
      vs_se_t2: '10:00 AM – 5:00 PM',
      vs_sv_cta: 'Vista de Calle ↗',
      vs_se_sv_title: 'Abrir tienda Suite E en Google Street View',
      vs_se_sv_alt: 'Plaza The Historic Candle Factory mostrando la tienda Price Point Outlet Suite E sobre Richmond Rd en Williamsburg, VA',
      vs_s9_eyebrow: 'Entregas y Logística · 7521 Richmond Rd, Suite 9',
      vs_s9_tag: 'Suite 9 · Almacén Comercial',
      vs_s9_appt: 'Solo con Cita Previa',
      vs_s9_note_a: 'Carga comercial programada, ',
      vs_s9_note_pallet: 'reventa mayorista de paletas',
      vs_s9_note_mid: ' y ',
      vs_s9_note_don: 'retiro de donaciones',
      vs_s9_note_end: '.',
      vs_s9_sv_title: 'Abrir almacén y muelle de carga Suite 9 en Google Street View',
      vs_s9_sv_alt: 'Almacén comercial y muelle de carga techado Suite 9 de Price Point Outlet en 7521 Richmond Rd, Williamsburg, VA',
      vs_s9_behind: 'Detrás de',
      vs_spec_kicker: 'Horarios Festivos y Especiales',
      vs_spec_kicker_festive: 'Horario Festivo de Navidad',
      vs_spec_closed: 'Cerrado',
      vs_spec_closed_xmas: 'Cerrado · ¡Feliz Navidad!',
      vs_spec_tag_bonus: '🎁 Día Extra Navideño',
      vs_spec_tag_xeve: '🎄 Nochebuena',
      vs_spec_tag_xmas: '🎅 Navidad',
      vs_spec_tag_nyeve: '🥂 Víspera de Año Nuevo',
      vs_spec_tag_nyday: '✨ Año Nuevo',
      vs_spec_foot_pre26: '✨ ¡Felices fiestas, Williamsburg! Nuestro horario regular (Jue–Sáb 10a–6p · Dom 10a–5p) regresa el sáb. 26 de dic.',
      vs_spec_foot_post25: '✨ ¡Les deseamos un próspero Año Nuevo a toda nuestra comunidad!',
      vs_call_cta: 'Llamar al (757) 504-4436',
      vs_msg_fb: 'Escribir por Facebook',
      vs_copy_addr: 'Copiar Dirección',
      vs_copied_addr: '¡Dirección Copiada!',
      vs_maps: 'Abrir en Google Maps',
      vs_fb: 'Síguenos en Facebook',
      vs_rt_kicker: 'Tráfico en Vivo de Google · Ruta',
      vs_rt_h2: 'Planifique Su Viaje a Price Point Outlet',
      vs_rt_label: 'Paso 1: Escriba Desde Dónde Sale',
      vs_rt_hint: 'Escriba su dirección, ciudad o código postal abajo (o haga clic en Usar Mi Ubicación para GPS) y luego toque Ver Tiempo para ver minutos en vivo, millas y el tráfico actual.',
      vs_rt_placeholder: 'Ejemplo: 401 W Duke of Gloucester St o 23185',
      vs_rt_gps: 'Usar Mi Ubicación',
      vs_rt_gps_locating: 'Ubicando…',
      vs_rt_calc: 'Ver Tiempo',
      vs_rt_from_prefix: 'Saliendo desde',
      vs_rt_loading: 'Consultando tráfico en vivo de Google…',
      vs_rt_traffic_clear: 'Tráfico Fluido',
      vs_rt_traffic_mod: 'Tráfico Moderado',
      vs_rt_traffic_heavy: 'Tráfico Intenso',
      vs_rt_estimated: 'Viaje Estimado',
      vs_rt_via_prefix: 'Ruta más rápida por',
      vs_rt_min_unit: 'min',
      vs_rt_mi_unit: 'mi',
      vs_rt_get_dir: 'Paso 2: Abrir Indicaciones Paso a Paso',
      vs_rt_nav_hint: 'Elija su aplicación de mapas favorita abajo para iniciar indicaciones GPS hasta nuestro estacionamiento:',
      vs_rt_nav_gmaps: 'Google Maps ↗',
      vs_rt_nav_apple: 'Apple Maps ↗',
      vs_rt_nav_waze: 'Waze ↗',
      vs_rt_err_empty: 'Escriba primero su dirección, ciudad o código postal (o haga clic en Usar Mi Ubicación).',
      vs_rt_err_gps: 'No se pudo leer su ubicación GPS. Escriba su dirección, ciudad o código postal.',
      vs_rt_err_route: 'No se pudo calcular la ruta desde ese punto. Pruebe con una ciudad o código postal cercano.',
      vs_rt_my_gps_label: 'Su Ubicación Actual',
      vs_map_h2: 'Mapa Interactivo',
      vs_map_iframe_title: 'Mapa interactivo de Google para Price Point Outlet en 7521-E Richmond Rd, Williamsburg, VA 23188',
      vs_camp_9_dock_link: 'Abrir Pin del Muelle en Google Maps ↗',
      vs_camp_tip_h: 'Referencia Vial Local',
      vs_camp_tip_p: 'Ubicados sobre US-60 (Richmond Rd) en Norge, a pocos minutos de I-64 Salida 231A (Norge / Croaker) y Salida 234 (Lightfoot). Desde la Ruta 199 (Humelsine Pkwy), tome la salida US-60 Oeste / Lightfoot y gire al oeste (a la izquierda) por Richmond Rd durante 3.5 millas.',
      vs_contact_h2: '¿Preguntas? Contáctenos',
      vs_contact_p: '¿Tiene preguntas sobre horarios, algún producto publicado en Ofertas del Día o su primera visita? Llame a nuestra tienda Suite E en horario de atención, escríbanos por Facebook o haga clic en Envíenos un Mensaje abajo.',
      vs_contact_phone_lbl: 'Teléfono de Tienda (Jue–Dom)',
      vs_contact_fb_lbl: 'Consultas Rápidas por Messenger',
      vs_msg_open_kicker: 'Correo Directo a Nuestro Equipo',
      vs_msg_open_btn: 'Envíenos un Mensaje',
      vs_msg_name_lbl: 'Su Nombre',
      vs_msg_name_ph: 'Nombre y apellido',
      vs_msg_email_lbl: 'Su Correo Electrónico',
      vs_msg_email_ph: 'usted@ejemplo.com',
      vs_msg_body_lbl: 'Su Mensaje',
      vs_msg_body_ph: 'Escriba su pregunta o mensaje aquí...',
      vs_msg_send_btn: 'Enviar Mensaje',
      vs_msg_sending: 'Enviando…',
      vs_msg_sent_ok: '¡Mensaje enviado! Gracias—nuestro equipo le responderá pronto por correo.',
      vs_msg_activate_note: 'Se envió un correo único de activación al Gmail de la tienda—haga clic en Activate Form en Gmail para activar.',
      vs_msg_err_fields: 'Por favor complete su nombre, correo electrónico y mensaje.',
      vs_msg_err_send: 'No se pudo enviar su mensaje en este momento. Inténtelo de nuevo en unos instantes.',
      vs_b2b_h: 'Perfil Corporativo y Proveedores',
      vs_b2b_p: 'Para compras de paletas de liquidación al por mayor, adquisiciones universitarias y gubernamentales (Virginia eVA y GPC Federal), programación en muelle Suite 9, donaciones o verificación comercial:',
      vs_cap_btn: 'Descargar Declaración de Capacidades (PDF)',
      vs_dt_ent: 'Entidad Legal',
      vs_dd_ent: 'DP Productions Inc. (VA SCC #08204760 · Est. 2017)',
      vs_dt_dba: 'Nombre Comercial (DBA)',
      vs_dd_dba: 'Price Point Outlet (VA SCC DBA #2508198962402)',
      vs_dt_own: 'Dueña y Fundadora',
      vs_dd_own: 'Amanda Fekete',
      vs_dt_cls: 'Clasificación',
      vs_dd_cls: 'Pequeña Empresa Propiedad de Mujer en VA',
      vs_dt_eva: 'ID Virginia eVA',
      vs_dd_eva: 'SUP379054 · VLIN VA10143610 (Tarjeta SPCC)',
      vs_dt_uei: 'UEI Federal SAM.gov',
      vs_dd_uei: 'T1ZUJUZ99LW8 (Tarjeta GPC)',
      vs_dt_jur: 'Jurisdicción y Licencia',
      vs_dd_jur: 'Condado de James City, VA · BPOL #908277',
      vs_dt_tax: 'Documentación Fiscal',
      vs_dd_tax: 'W-9 a Solicitud · Formularios ST-10 y ST-12 VA',
      vs_dt_fac: 'Instalaciones',
      vs_dd_fac: '7521-E (Tienda) · 7521 Suite 9 (Almacén)',
      vs_dt_naics: 'Códigos NAICS y NIGP',
      vs_dd_naics: 'NAICS 455219 · 459999 · 423990 | NIGP 57800 (+37)',

      jb_kicker: 'Empleo y Equipo · Williamsburg, VA',
      jb_h1: 'Oportunidades de Empleo',
      jb_sub: 'Conozca los puestos de tienda, almacén e inspección y marketing digital que respaldan a Price Point Outlet en Suite E y Suite 9 en Williamsburg—ofreciendo ahorros de 40% a 70% bajo retail todos los días.',
      jb_status_h: 'Estado Actual: No Hay Vacantes Abiertas en Este Momento',
      jb_status_p: 'Actualmente no hay vacantes abiertas para ninguno de los puestos a continuación. Conozca nuestras descripciones de puesto a medida que nuestra tienda en Williamsburg crece, o envíe su currículum para futuras oportunidades.',
      jb_status_pill: 'Sin Vacantes Actuales',
      jb_sec_kicker: 'Operaciones de Tienda, Almacén y Canales Digitales',
      jb_sec_h2: 'Áreas y Puestos de Trabajo',
      jb_sec_note: '7521-E Richmond Rd (Tienda) y 7521 Richmond Rd, Suite 9 (Almacén) · Williamsburg, VA',
      jb_closed_badge: 'Sin Vacantes Actuales',
      jb_r1_dept: 'Tienda Suite E · Turnos Jue–Dom',
      jb_r1_title: 'Asociado de Ventas (Retail Associate)',
      jb_r1_desc: 'Da la bienvenida a los clientes en la sala de ventas, apoya en estantes de marcas y contenedores de descuento, y mantiene una atención rápida, amable y ordenada en caja.',
      jb_r1_b1: 'Brindar atención amable al cliente y cobro preciso en punto de venta.',
      jb_r1_b2: 'Resurtir estantes y renovar los contenedores de descuento de $4 a $1 durante el día.',
      jb_r1_b3: 'Mantener pasillos limpios, ordenados y con etiquetas de precio claras.',
      jb_r1_type: 'Medio Tiempo / Tiempo Completo',
      jb_r2_dept: 'Almacén Suite 9 · Recepción Lun–Mié',
      jb_r2_title: 'Almacén y Logística (Warehouse & Logistics)',
      jb_r2_desc: 'Recibe tarimas comerciales, desempaca excedentes de grandes tiendas, prueba electrodomésticos y electrónica, y prepara mercancía verificada para la apertura del jueves.',
      jb_r2_b1: 'Descargar carga comercial y cajas Gaylord de forma segura con patín hidráulico.',
      jb_r2_b2: 'Inspeccionar, conectar y verificar el funcionamiento frente a valores minoristas.',
      jb_r2_b3: 'Clasificar, etiquetar precios y organizar traslados entre Suite 9 y Suite E.',
      jb_r2_type: 'Medio Tiempo / Horario Flexible',
      jb_r3_dept: 'Suite E y Digital · Horario Híbrido',
      jb_r3_title: 'Marketing y Presencia en Línea',
      jb_r3_desc: 'Presenta en línea las llegadas diarias a piso, fotografía ofertas destacadas con comparativas de precio minorista e impulsa la comunidad en redes sociales locales.',
      jb_r3_b1: 'Fotografiar productos de marca recién surtidos y ofertas destacadas de la semana.',
      jb_r3_b2: 'Publicar ofertas diarias en Facebook que alimentan nuestro catálogo web en vivo.',
      jb_r3_b3: 'Difundir anuncios de tienda, resurtido de contenedores y alianzas solidarias.',
      jb_r3_type: 'Medio Tiempo / Híbrido',
      jb_fut_kicker: 'Futuras Vacantes',
      jb_fut_h2: 'Deje Su Currículum en Archivo Para Futuras Vacantes',
      jb_fut_p: 'Aunque actualmente no hay vacantes abiertas, siempre nos alegra conocer vecinos responsables y orientados al servicio en Greater Williamsburg. Envíe una breve presentación y su currículum indicando el puesto de interés en el asunto para tener su información en archivo cuando se abra una vacante.',
      jb_eoe: 'DP Productions Inc. DBA Price Point Outlet es un Empleador con Igualdad de Oportunidades en el Condado de James City, Virginia.',
      jb_fut_cta: 'Enviar Currículum Para Archivo Futuro',

      rv_h1: 'Lo Que Dicen Nuestros Clientes',
      rv_sub: '¡Si nunca nos ha visitado, ver para creer! ¡Y si ya vino, ya lo sabe! Si ya conoce el ahorro y la variedad que brindamos a nuestra comunidad, por favor comparta una reseña sincera sobre nuestras ofertas o su experiencia. ¡Por favor y muchas gracias!',
      rv_btn_google: 'Dejar Reseña en Google ↗',
      rv_btn_fb: 'Dejar Reseña en Facebook ↗',
      rv_btn_yelp: 'Dejar Reseña en Yelp ↗',
      rv_seal_sub: 'Reseñas Verificadas de 4★ y 5★',
      rv_feed_sr: 'Reseñas Verificadas de 4 y 5 Estrellas',
      rv_syncing: 'Cargando reseñas verificadas de 4★ y 5★...',
      rv_flt_all: 'Todas las Reseñas (4★–5★)',
      rv_flt_fb: 'Facebook',
      rv_flt_gg: 'Google',
      rv_srt_new: 'Orden: Más Recientes',
      rv_srt_old: 'Orden: Más Antiguas',
      rv_recommends: 'Recomienda',
      rv_verified_fb: 'Cliente Verificado en Facebook',
      rv_verified_gg: 'Cliente Verificado en Google',
      rv_view_src: 'Ver Reseña ↗',
      rv_load_more: 'Ver Más Reseñas',
      rv_gg_empty_h: 'Comparta Su Experiencia en Google Maps',
      rv_gg_empty_p: '¿Ya visitó nuestra tienda Suite E en Williamsburg? ¡Déjenos su reseña en Google para ayudar a más vecinos a descubrir Price Point Outlet!',
      rv_gg_empty_cta: 'Abrir Price Point Outlet en Google Maps ↗',
      rv_stage_aww: '¡AWWW!',
      rv_stage_thanks: '¡Gracias, {name}!',
      rv_stage_sr: 'Mascota animada de Price Point Outlet poniéndose gafas de lectura para leer reseñas reales, compartiendo respuestas de la dueña y enviando corazones de agradecimiento',
      rv_stage_reply_from: 'Amanda Fekete · Respuesta de la Dueña',
      rv_owner_reply_lbl: 'Respuesta de Amanda Fekete, Dueña',
      rv_verified_pill_lbl: 'Calificaciones Verificadas en Google y Facebook',

      wp_h1: 'Paletas de Liquidación al por Mayor y Lotes Para Revendedores en Virginia',
      wp_sub: 'Evite pagar cientos de dólares en fletes LTL a intermediarios fuera del estado. Compre paletas de excedentes de grandes tiendas, cajas Gaylord y lotes de alto margen directamente en nuestro muelle techado en 7521 Richmond Rd, Suite 9—a minutos de la I-64 entre Richmond y Hampton Roads.',
      wp_v1_tag: 'Revendedores en Línea',
      wp_v1_h: 'Vendedores de eBay, Whatnot y Marketplace',
      wp_v1_p: 'Mercancía general de alto conteo de piezas, electrónica, herramientas, juguetes y cajas misteriosas de Amazon con excelente margen unitario.',
      wp_v1_b1: 'Ideal para subastas en vivo, publicaciones por artículo y ventas locales en Marketplace.',
      wp_v1_b2: 'Opciones por paleta individual o caja Gaylord para crecer a su propio ritmo.',
      wp_v1_b3: 'Marcas nacionales reconocidas con alta demanda de búsqueda en línea.',
      wp_v2_tag: 'Tiendas y Mercados',
      wp_v2_h: 'Tiendas de Descuento, Puestos y Pulgas',
      wp_v2_p: 'Artículos del hogar, cocina, pequeños electrodomésticos, ropa de cama y temporada disponibles por paleta individual o por lote—sin mínimo de camión completo.',
      wp_v2_b1: 'Diseñado para resurtido semanal de bins, tiendas de descuento y puestos de mercado.',
      wp_v2_b2: 'Combine varias categorías en un mismo retiro sin mínimos de tráiler completo.',
      wp_v2_b3: 'Rotación semanal constante de camiones para mantener inventario fresco cada semana.',
      wp_cat_kicker: 'Categorías Rotativas de Excedentes',
      wp_cat_h2: 'Tipos de Paletas al por Mayor Que Manejamos',
      wp_cat_sub: 'Los lotes rotan cada semana conforme llegan nuevos camiones comerciales a nuestro almacén Suite 9:',
      wp_c1_h: 'Mercancía General y Cajas Gaylord Mixtas',
      wp_c1_p: 'Cajas Gaylord de excedentes minoristas con alto número de artículos, ideales para tiendas de bins, subastas en vivo y reventa.',
      wp_c2_h: 'Cocina y Pequeños Electrodomésticos',
      wp_c2_p: 'Paletas de electrodomésticos de cocina, utensilios, aspiradoras y cuidado del piso de marcas reconocidas.',
      wp_c3_h: 'Herramientas, Ferretería y Mejora del Hogar',
      wp_c3_p: 'Herramientas eléctricas y manuales, iluminación, accesorios de plomería/electricidad y organización.',
      wp_c4_h: 'Juguetes, LEGO, Bebé y Temporada',
      wp_c4_p: 'Juguetes de marca, artículos para bebé, patio y jardín, y decoración de temporada.',
      wp_c5_h: 'Decoración, Cama, Baño y Esenciales',
      wp_c5_p: 'Ropa de cama, decoración del hogar, cuidado personal y artículos esenciales de alta rotación.',
      wp_form_h2: 'Consultar Inventario Actual de Paletas y Agendar Retiro',
      wp_form_p: 'Indíquenos qué categorías o cantidad de paletas busca. Le responderemos con disponibilidad actual, precios y horarios de carga.',
      wp_f_name_lbl: 'Su Nombre',
      wp_f_name_ph: 'Nombre y apellido',
      wp_f_biz_lbl: 'Negocio, Escuela, Agencia o Canal de Reventa (Opcional)',
      wp_f_biz_ph: 'Ejemplo: Tienda Local, Vendedor en Whatnot, Universidad / Agencia',
      wp_f_email_lbl: 'Correo Electrónico',
      wp_f_email_ph: 'usted@negocio.com',
      wp_f_phone_lbl: 'Número de Teléfono',
      wp_f_phone_ph: '(757) 555-0199',
      wp_f_msg_lbl: 'Categorías de Paletas y Cantidad Aproximada',
      wp_f_msg_ph: 'Ejemplo: Busco 1 a 3 paletas de mercancía general o electrodomésticos esta semana (Formulario ST-10 / ST-12, tarjeta SPCC o 7% impuesto VA)...',
      wp_f_btn: 'Enviar Consulta Mayorista de Paletas',
      wp_f_ok: '¡Consulta enviada! Nuestro equipo de Suite 9 le responderá pronto con las paletas disponibles.',
      wp_dock_h2: 'Retiro Local Entre Hampton Roads y Richmond',
      wp_dock_p: 'Ubicados en The Historic Candle Factory, 7521 Richmond Rd, Suite 9, Williamsburg, VA 23188—a pocos minutos de I-64 Salida 231A (Norge / Croaker), Salida 234 (Lightfoot) y la Ruta 199.',
      wp_dock_b1: 'Retiro Autoservicio en Muelle (Con Cita): Llevamos sus paletas al muelle techado (rampa y patín hidráulico disponibles); el comprador realiza la carga a su vehículo.',
      wp_dock_b2: 'Impuestos y Exenciones: Exento con Formulario ST-10 de Virginia (reventa) o ST-12 (gobierno/universidades); 7% de impuesto de venta sin certificado.',
      wp_dock_b3: 'Pin Exacto del Muelle: 37°22\'17.4"N 76°46\'36.4"W (detrás de HoneyButter\'s y Pizza Hut).',
      wp_dock_b4: 'Proveedor Mayorista Verificado: DP Productions Inc. DBA Price Point Outlet (eVA SUP379054 · SAM.gov UEI T1ZUJUZ99LW8 · CAGE 293G3 · NAICS 455219 / 423990).',
      wp_gov_kicker: 'Universidades, Escuelas y Agencias Públicas',
      wp_gov_h2: 'Compras Institucionales con Virginia eVA, SPCC y GPC Federal',
      wp_gov_p: 'Multiplique el presupuesto de su universidad, distrito escolar, municipio o agencia pública con ahorros del 40% al 70% y retiro inmediato en Williamsburg. Surtimos electrodomésticos, muebles de oficina y dormitorio, estantería, contenedores plásticos, limpieza, herramientas y lotes por paleta en Suite E y Suite 9.',
      wp_gov_b1: 'Compra directa exenta de impuestos en tienda Suite E (Jue–Dom) o retiro comercial programado en muelle Suite 9.',
      wp_gov_b2: 'Aceptamos tarjetas Visa SPCC de Virginia y GPC Federal (microcompras hasta $10,000), órdenes de compra eVA y ACH.',
      wp_gov_b3: 'Recibos detallados de punto de venta, cotizaciones formales y exención fiscal con Formulario ST-12 de Virginia.',
      wp_gov_pdf_btn: 'Descargar Declaración de Capacidades (PDF)',
      wp_gov_quote_btn: 'Solicitar Cotización o Retiro Institucional',
      wp_gov_panel_kicker: 'Identificadores Activos de Proveedor Gubernamental',
      wp_gov_c1_lbl: 'ID Proveedor Virginia eVA',
      wp_gov_c1_val: 'SUP379054',
      wp_gov_c1_sub: 'VLIN: VA10143610 · Órdenes eVA y Visa SPCC',
      wp_gov_c2_lbl: 'UEI Federal SAM.gov',
      wp_gov_c2_val: 'T1ZUJUZ99LW8',
      wp_gov_c2_sub: 'Activo · CAGE 293G3 · Tarjeta GPC Federal (≤ $10,000)',
      wp_gov_c3_lbl: 'Códigos NAICS y NIGP eVA',
      wp_gov_c3_val: '455219 · 459999 · 423990',
      wp_gov_c3_sub: 'NIGP Principal 57800 + 37 Clases Institucionales',
      wp_gov_c4_lbl: 'Entidad Corporativa y Exención',
      wp_gov_c4_val: 'DP Productions Inc.',
      wp_gov_c4_sub: 'Empresa de Mujer en VA · SCC #08204760 · ST-12',
      wp_faq_h2: 'Preguntas Frecuentes — Paletas al por Mayor',
      wp_faq_q1: '¿Necesito un certificado de reventa o el Formulario ST-10 de Virginia para comprar una paleta?',
      wp_faq_a1: 'No—tanto negocios registrados como revendedores individuales pueden comprar. Quienes presenten un Formulario ST-10 de Virginia firmado (o ST-14 fuera del estado) compran exentos de impuestos; sin certificado se aplica el 7% de impuesto de venta de Virginia.',
      wp_faq_q2: '¿Puedo comprar una sola paleta sin mínimo de camión completo?',
      wp_faq_a2: 'Sí. No necesita comprar un tráiler completo. Atendemos a vendedores de eBay, Whatnot y Facebook Marketplace, puestos de mercado y tiendas independientes que compran paletas individuales o lotes múltiples—sin cargos de flete LTL.',
      wp_faq_q3: '¿Cómo funciona el retiro en el muelle Suite 9 y ustedes cargan mi vehículo?',
      wp_faq_a3: 'Los retiros se agendan con cita previa en nuestro muelle techado en 7521 Richmond Rd, Suite 9, Williamsburg, VA 23188. Sacamos sus paletas al muelle y podemos facilitar una rampa metálica (dock plate) y patín hidráulico (pallet jack), pero la carga al vehículo corre por cuenta del comprador—no asistimos en la carga. Muchos clientes retroceden hasta el muelle y pasan la mercancía a mano a su vehículo, o cargan directo a su camión o remolque.',
      wp_faq_q4: '¿Las paletas son venta final y cómo consulto disponibilidad esta semana?',
      wp_faq_a4: 'Todas las paletas de liquidación y cajas Gaylord se venden tal como están (venta final). Como el inventario rota con cada camión recibido, envíe el formulario arriba o llame al (757) 504-4436 para consultar categorías disponibles, precios por paleta y horarios de retiro.',
      wp_faq_q5: '¿Aceptan órdenes de Virginia eVA, tarjetas institucionales Visa SPCC y compras exentas con Formulario ST-12?',
      wp_faq_a5: 'Sí. DP Productions Inc. DBA Price Point Outlet es proveedor activo registrado en Virginia eVA (eVA ID: SUP379054, VLIN: VA10143610) y cuenta con UEI Federal SAM.gov T1ZUJUZ99LW8. Aceptamos tarjetas institucionales Visa SPCC de Virginia y GPC Federal para microcompras de hasta $10,000, órdenes de compra eVA y exenciones fiscales Formulario ST-12 para universidades, escuelas y agencias públicas tanto en nuestra tienda Suite E como en el muelle Suite 9.'
    }
  };

  const isEsPath = /^\/es(?:\/|$)/.test(window.location.pathname || '');
  const isStaticLocalizedPage = document.body && ['bin-store', 'hampton-roads-outlet', 'thrift-store-alternative'].includes(document.body.getAttribute('data-page'));
  let lang = isEsPath || document.documentElement.lang === 'es' ? 'es' : 'en';
  if (!isEsPath && !isStaticLocalizedPage) {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'es' || saved === 'en') lang = saved;
    } catch (_) {}
  } else {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch (_) {}
  }

  function routeHref(cleanEnPath) {
    if (!cleanEnPath || !cleanEnPath.startsWith('/')) return cleanEnPath;
    if (cleanEnPath.startsWith('/assets/')) return cleanEnPath;
    if (lang !== 'es') return cleanEnPath;
    if (cleanEnPath === '/') return '/es/';
    if (cleanEnPath.startsWith('/#')) return `/es/${cleanEnPath.slice(1)}`;
    if (cleanEnPath === '/es') return '/es/';
    if (cleanEnPath.startsWith('/es/')) return cleanEnPath;
    return `/es${cleanEnPath}`;
  }

  function alternateLangHref() {
    const matchedPage = PAGES.find((p) => p.id === activePage);
    const rawPath = window.location.pathname || '/';
    const stripped = rawPath.replace(/^\/es(?=\/|$)/, '') || '/';
    const cleanBase = matchedPage
      ? matchedPage.href
      : stripped === '/index.html'
        ? '/'
        : stripped.replace(/\.html$/, '');
    if (lang === 'en') {
      return cleanBase === '/' ? '/es/' : `/es${cleanBase}`;
    }
    return cleanBase;
  }

  function syncUrlWithLang() {
    try {
      const rawPath = window.location.pathname || '/';
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      const stripped = rawPath.replace(/^\/es(?=\/|$)/, '') || '/';
      const cleanBase = stripped === '/index.html' ? '/' : stripped.replace(/\.html$/, '');
      const nextPath = lang === 'es' ? (cleanBase === '/' ? '/es/' : `/es${cleanBase}`) : cleanBase;
      if (nextPath !== rawPath) {
        window.history.replaceState(null, '', `${nextPath}${search}${hash}`);
      }
    } catch (_) {}
  }

  const activePage = document.body.getAttribute('data-page') || 'showroom';
  let filter = 'all';
  let sortBy = 'newest';
  const FB_CACHE_KEY = 'ppo_fb_feed_v1';
  let posts = [];
  let feedLoaded = false;
  let feedState = 'loading';
  let feedTimerStarted = false;
  let lastFeedStatusMsg = '';
  let feedStatusTimer = null;
  try {
    const cachedFb = sessionStorage.getItem(FB_CACHE_KEY);
    if (cachedFb) {
      const parsedFb = JSON.parse(cachedFb);
      if (parsedFb && Array.isArray(parsedFb.posts) && parsedFb.posts.length) {
        posts = parsedFb.posts;
        feedLoaded = true;
        feedState = 'live';
      }
    }
  } catch (_) {}

  const FB_REVIEWS_URL = 'https://www.facebook.com/profile.php?id=61581888696342&sk=reviews';
  const FALLBACK_REVIEWS = [
    {
      id: 'fb_f1',
      source: 'facebook',
      stars: 5,
      recommends: true,
      author: "D'Lynn Amatrone",
      text: 'This is quickly becoming my new favorite store in town! So many new and different items each and every time I stop in, all at excellent prices too. If you haven’t stopped in yet, you’ve gotta check this place out!',
      createdAt: '2026-09-03T17:24:52+0000',
      url: FB_REVIEWS_URL
    },
    {
      id: 'fb_f2',
      source: 'facebook',
      stars: 5,
      recommends: true,
      author: 'Stacy Masters',
      text: 'Super friendly service and great prices. It’s like a treasure hunt each time we go. You never know what you’ll find!',
      createdAt: '2026-08-26T09:49:31+0000',
      url: FB_REVIEWS_URL
    },
    {
      id: 'fb_f3',
      source: 'facebook',
      stars: 5,
      recommends: true,
      author: 'Alicia Burney',
      text: 'We love this store! Owner is awesome. Prices are great and always something new to find each week. Definitely check it out.',
      createdAt: '2026-08-22T15:28:46+0000',
      url: FB_REVIEWS_URL
    }
  ];
  let reviewItems = [];
  let reviewsLoaded = false;
  let revSourceFilter = 'all';
  let revSort = 'newest';
  let revLimit = 12;
  let revOverallScore = 4.95;
  let revSourcesMeta = { fbRating: null, fbTotal: 0, ggRating: null, ggTotal: 0 };
  const GBP_CACHE_KEY = 'ppo_gbp_sync_v2';
  const GBP_CACHE_TTL_MS = 300000;
  let gbpSyncData = null;
  let gbpSyncFresh = false;
  try {
    const cachedGbp = sessionStorage.getItem(GBP_CACHE_KEY);
    if (cachedGbp) {
      const parsedGbp = JSON.parse(cachedGbp);
      if (parsedGbp && parsedGbp.data && parsedGbp.data.configured && parsedGbp.data.ok) {
        gbpSyncData = parsedGbp.data;
        gbpSyncFresh = typeof parsedGbp.ts === 'number' && Date.now() - parsedGbp.ts < GBP_CACHE_TTL_MS;
      }
    }
  } catch (_) {}

  const DEPARTMENTS = [
    { key: 'dept_1_h', dot: 'bg-[#00d09c]' },
    { key: 'dept_2_h', dot: 'bg-[#ffde59]' },
    { key: 'dept_3_h', dot: 'bg-[#ff1fa9]' },
    { key: 'dept_4_h', dot: 'bg-[#00d09c]' },
    { key: 'dept_5_h', dot: 'bg-[#ffde59]' },
    { key: 'dept_6_h', dot: 'bg-[#ff1fa9]' },
    { key: 'dept_7_h', dot: 'bg-[#00d09c]' },
    { key: 'dept_8_h', dot: 'bg-[#ffde59]' },
    { key: 'dept_9_h', dot: 'bg-[#ff1fa9]' },
    { key: 'dept_10_h', dot: 'bg-[#00d09c]' },
    { key: 'dept_11_h', dot: 'bg-[#ffde59]' }
  ];

  const FALLBACK_POSTS = [
    {
      msg: "Kitchen & Small Appliances — Visit our Facebook page for today's posted arrivals.",
      msgEs: 'Cocina y Pequeños Electrodomésticos — Visite nuestra página de Facebook para ver las llegadas de hoy.',
      price: '',
      priceNum: null,
      isSold: false,
      images: [{ src: '/assets/categories/kitchen.webp' }],
      url: FB_PAGE_URL,
      time: null
    },
    {
      msg: "Tested Consumer Electronics — Visit our Facebook page for today's posted arrivals.",
      msgEs: 'Electrónica Probada en Tienda — Visite nuestra página de Facebook para ver las llegadas de hoy.',
      price: '',
      priceNum: null,
      isSold: false,
      images: [{ src: '/assets/categories/electronics.webp' }],
      url: FB_PAGE_URL,
      time: null
    },
    {
      msg: "Tools & Hardware — Visit our Facebook page for today's posted arrivals.",
      msgEs: 'Herramientas y Ferretería — Visite nuestra página de Facebook para ver las llegadas de hoy.',
      price: '',
      priceNum: null,
      isSold: false,
      images: [{ src: '/assets/categories/tools.webp' }],
      url: FB_PAGE_URL,
      time: null
    },
    {
      msg: "Baby Gear, Home Decor & Essentials — Visit our Facebook page for today's posted arrivals.",
      msgEs: 'Artículos para Bebé, Decoración y Hogar — Visite nuestra página de Facebook para ver las llegadas de hoy.',
      price: '',
      priceNum: null,
      isSold: false,
      images: [{ src: '/assets/categories/baby.webp' }],
      url: FB_PAGE_URL,
      time: null
    }
  ];

  function t(key) {
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || '';
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getPostMessage(p) {
    if (!feedLoaded && lang === 'es' && p.msgEs) return p.msgEs;
    return p.msg || '';
  }

  function getClientEasternClock() {
    try {
      if (typeof Temporal !== 'undefined' && Temporal.Now && typeof Temporal.Now.zonedDateTimeISO === 'function') {
        const zdt = Temporal.Now.zonedDateTimeISO('America/New_York');
        const isoDays = ['', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
        const pad = (n) => String(n).padStart(2, '0');
        return {
          weekday: isoDays[zdt.dayOfWeek] || '',
          minutesOfDay: zdt.hour * 60 + zdt.minute,
          dateStr: `${zdt.year}-${pad(zdt.month)}-${pad(zdt.day)}`
        };
      }
    } catch (_) {}
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'long',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).formatToParts(new Date());
      const get = (type) => parts.find((p) => p.type === type)?.value || '';
      const rawHr = parseInt(get('hour') || '0', 10);
      const hr = rawHr === 24 ? 0 : rawHr;
      const min = parseInt(get('minute') || '0', 10);
      return {
        weekday: get('weekday').toUpperCase(),
        minutesOfDay: hr * 60 + min,
        dateStr: `${get('year')}-${get('month')}-${get('day')}`
      };
    } catch (_) {
      return { weekday: '', minutesOfDay: null, dateStr: '' };
    }
  }

  function getGbpLangSchedule() {
    const h = gbpSyncData && gbpSyncData.hours && gbpSyncData.hours.ok ? gbpSyncData.hours : null;
    return h && h.schedule && h.schedule[lang] ? h.schedule[lang] : null;
  }

  function getStoreStatus() {
    const h = gbpSyncData && gbpSyncData.hours && gbpSyncData.hours.ok ? gbpSyncData.hours : null;
    const sched = getGbpLangSchedule();
    const baseSubline = (sched && sched.headerLine) || t('hdr_hours_full');

    if (h) {
      if (h.isTemporarilyClosed) {
        return { open: false, special: true, badge: t('hdr_temp_closed'), subline: baseSubline };
      }
      const clk = getClientEasternClock();
      const sameEasternDate = !clk.dateStr || !h.easternDate || clk.dateStr === h.easternDate;

      if (h.isSpecialHoursToday && sameEasternDate) {
        if (h.isHolidayClosedToday) {
          return { open: false, special: true, badge: t('hdr_holiday_closed'), subline: baseSubline };
        }
        const openSpecialNow =
          Array.isArray(h.todaySpecialPeriods) && h.todaySpecialPeriods.length && clk.minutesOfDay !== null
            ? h.todaySpecialPeriods.some((p) => !p.closed && clk.minutesOfDay >= p.openMin && clk.minutesOfDay < p.closeMin)
            : Boolean(h.isOpenNow);
        const sub = h.todayHoursText ? `${t('hdr_today_prefix')}: ${h.todayHoursText}` : baseSubline;
        return {
          open: openSpecialNow,
          special: true,
          badge: openSpecialNow ? t('hdr_special_open') : t('hdr_special_hours'),
          subline: sub
        };
      }

      let isOpenRegular = Boolean(h.isOpenNow);
      let activeWeekday = h.easternWeekday || '';
      if (h.schedule && Array.isArray(h.schedule.periods) && clk.weekday && clk.minutesOfDay !== null) {
        activeWeekday = clk.weekday;
        isOpenRegular = h.schedule.periods.some(
          (p) => p.day === clk.weekday && clk.minutesOfDay >= p.openMin && clk.minutesOfDay < p.closeMin
        );
      }

      if (isOpenRegular) {
        return { open: true, special: false, badge: t('hdr_open_now'), subline: baseSubline };
      }

      const openWeekdays =
        h.schedule && Array.isArray(h.schedule.openWeekdays)
          ? h.schedule.openWeekdays
          : ['THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
      if (activeWeekday && !openWeekdays.includes(activeWeekday)) {
        return { open: false, special: false, badge: (sched && sched.intakeBadge) || t('hdr_intake'), subline: baseSubline };
      }
      return { open: false, special: false, badge: t('hdr_hours_kicker'), subline: baseSubline };
    }

    try {
      const clk = getClientEasternClock();
      if (['THURSDAY', 'FRIDAY', 'SATURDAY'].includes(clk.weekday) && clk.minutesOfDay >= 600 && clk.minutesOfDay < 1080)
        return { open: true, special: false, badge: t('hdr_open_now'), subline: baseSubline };
      if (clk.weekday === 'SUNDAY' && clk.minutesOfDay >= 600 && clk.minutesOfDay < 1020)
        return { open: true, special: false, badge: t('hdr_open_now'), subline: baseSubline };
      if (['MONDAY', 'TUESDAY', 'WEDNESDAY'].includes(clk.weekday))
        return { open: false, special: false, badge: t('hdr_intake'), subline: baseSubline };
      return { open: false, special: false, badge: t('hdr_hours_kicker'), subline: baseSubline };
    } catch (_) {
      return { open: false, special: false, badge: t('hdr_hours_kicker'), subline: baseSubline };
    }
  }

  function renderHeader() {
    const mount = document.getElementById('siteHeader');
    if (!mount) return;
    const status = getStoreStatus();

    mount.innerHTML = `
      <header class="pt-4 pb-3 px-4 sm:px-6 lg:sticky lg:top-0 z-40">
        <div class="max-w-7xl mx-auto flex flex-col items-center gap-4">
          <div class="w-full grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-3.5">
            <!-- Left: Frosted Glass Address Pill Linking to Visit & Contact Us -->
            <div class="flex justify-center lg:justify-start order-2 lg:order-1">
              <a href="${routeHref('/visit')}" class="group inline-flex items-center gap-2.5 min-h-[48px] px-3.5 py-2 rounded-2xl ppo-hdr-glass-pill transition-all">
                <span class="w-9 h-9 rounded-xl ppo-hdr-icon-magenta flex items-center justify-center shrink-0 transition-colors">
                  <i data-lucide="map-pin" class="w-4 h-4" aria-hidden="true"></i>
                </span>
                <span class="text-left leading-snug">
                  <span class="block text-[11px] font-extrabold uppercase tracking-wider text-white/70 group-hover:text-[#00d09c] transition-colors">${esc(t('hdr_loc_kicker'))}</span>
                  <span class="block text-xs sm:text-sm font-extrabold text-white underline decoration-[#00d09c] decoration-2 underline-offset-4 group-hover:decoration-[#ff1fa9]">${esc(t('hdr_address'))}</span>
                </span>
              </a>
            </div>

            <!-- Center: White Studio Island Storefront Logo -->
            <div class="flex justify-center order-1 lg:order-2">
              <a href="${routeHref('/')}" class="ppo-hdr-logo-island inline-flex items-center justify-center shrink-0" aria-label="Price Point Outlet Home">
                <img src="/assets/logo.svg" alt="Price Point Outlet" width="320" height="142" fetchpriority="high" class="h-16 sm:h-20 lg:h-[84px] w-auto object-contain" />
              </a>
            </div>

            <!-- Right: Frosted Glass Store Hours + Language Switch -->
            <div class="flex flex-wrap items-center justify-center lg:justify-end gap-2.5 order-3">
              <a href="${routeHref('/visit')}" class="inline-flex items-center gap-2.5 min-h-[48px] px-3.5 py-2 rounded-2xl ppo-hdr-glass-pill ppo-hdr-glass-pill--hours transition-all">
                <span class="w-9 h-9 rounded-xl ppo-hdr-icon-mint flex items-center justify-center shrink-0">
                  <i data-lucide="clock" class="w-4 h-4" aria-hidden="true"></i>
                </span>
                <span class="text-left leading-snug">
                  <span class="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${status.open ? 'text-[#00d09c]' : 'text-white/75'}">
                    <span class="w-2 h-2 rounded-full ${status.open ? 'bg-[#00d09c] animate-pulse' : status.special ? 'bg-[#ff1fa9]' : 'bg-[#ffde59]'}"></span>
                    <span>${esc(status.badge)}</span>
                  </span>
                  <span class="block text-xs sm:text-sm font-extrabold text-white">${esc(status.subline || t('hdr_hours_full'))}</span>
                </span>
              </a>

              <a id="langSwitchBtn" href="${alternateLangHref()}" hreflang="${lang === 'en' ? 'es-US' : 'en-US'}" aria-label="¡Se habla español! Switch language between English and Spanish" class="group no-underline min-h-[48px] inline-flex flex-col items-center justify-center gap-1 px-1.5 rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffde59]">
                <span lang="es" class="text-[10.5px] font-bold tracking-wide text-[#ffde59] leading-none transition-colors">¡Se habla español!</span>
                <span class="ppo-lang-capsule inline-flex items-center gap-0.5 p-0.5 rounded-full transition-all">
                  <span class="px-2.5 py-1 rounded-full text-[11px] leading-none transition-all ${
                    lang === 'en'
                      ? 'bg-[#ffde59] text-[#0a2540] font-extrabold shadow-sm'
                      : 'text-white/70 group-hover:text-white font-semibold'
                  }">EN</span>
                  <span class="px-2.5 py-1 rounded-full text-[11px] leading-none transition-all ${
                    lang === 'es'
                      ? 'bg-[#ffde59] text-[#0a2540] font-extrabold shadow-sm'
                      : 'text-white/70 group-hover:text-white font-semibold'
                  }">ES</span>
                </span>
              </a>
            </div>
          </div>

          <nav aria-label="Primary" class="w-full overflow-x-auto no-scrollbar">
            <div class="hdr-nav-grid">
              ${PAGES.map((p) => {
                const on = activePage === p.id;
                return `<a href="${routeHref(p.href)}" style="--tab-accent:${p.accent}" ${on ? 'aria-current="page"' : ''} class="nav-2line-link hdr-awning-tab px-3.5">
                  <span class="hdr-tab-l1 text-[10px] font-extrabold uppercase tracking-wider ${
                    on ? 'text-[#00d09c]' : 'text-white/70'
                  }">${esc(t(p.l1))}</span> <span class="hdr-tab-l2 text-xs font-black uppercase tracking-tight ${
                    on ? 'text-[#ffde59]' : 'text-white'
                  }">${esc(t(p.l2))}</span>
                </a>`;
              }).join('')}
            </div>
          </nav>
        </div>
      </header>
    `;

    const btn = document.getElementById('langSwitchBtn');
    if (btn) {
      btn.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const nextLang = lang === 'en' ? 'es' : 'en';
        try { localStorage.setItem(LANG_KEY, nextLang); } catch (_) {}
        if (isStaticLocalizedPage) {
          e.preventDefault();
          window.location.href = alternateLangHref();
          return;
        }
        e.preventDefault();
        lang = nextLang;
        syncUrlWithLang();
        applyAllTranslations();
      });
    }
  }

  function renderFooter() {
    const mount = document.getElementById('siteFooter');
    if (!mount) return;
    const sched = getGbpLangSchedule();
    const footerHoursLine = (sched && sched.footerHours) || t('ftr_hours');
    const footerClosedLine = (sched && sched.footerClosed) || t('ftr_intake');
    const shopLinks = [
      { href: '/', label: t('nav_showroom') },
      { href: '/bin-store', label: lang === 'es' ? 'Tienda de Bins ($4–$1)' : 'Williamsburg Bin Store ($4–$1)' },
      { href: '/thrift-store-alternative-williamsburg', label: lang === 'es' ? 'Alternativa a Segunda Mano' : 'Thrift Store Alternative' },
      { href: '/hampton-roads-outlet', label: lang === 'es' ? 'Guía Hampton Roads y Península' : 'Hampton Roads & Peninsula Guide' },
      { href: '/wholesale-pallets', label: t('nav_wholesale') },
      { href: '/deals.xml', label: lang === 'es' ? 'Feed RSS de Ofertas en Vivo' : 'Live Deals RSS Feed', raw: true }
    ];
    const companyLinks = [
      { href: '/how-we-do-it', label: t('nav_how') },
      { href: '/reviews', label: t('nav_reviews') },
      { href: '/community', label: t('nav_community') },
      { href: '/meet-amanda', label: t('nav_amanda') },
      { href: '/jobs', label: t('nav_jobs') },
      { href: '/visit', label: t('nav_visit') }
    ];
    mount.innerHTML = `
      <footer class="bg-[#0a2540] text-white/85 border-t-4 border-[#ff1fa9] mt-16 ppo-footer-shell">
        <div class="max-w-7xl mx-auto">
          <div class="ppo-footer-grid">
            <div class="space-y-3">
              <a href="${routeHref('/')}" class="inline-flex items-center min-h-[44px] bg-white rounded-2xl px-4 py-2 border-2 border-[#00d09c]">
                <img src="/assets/logo.svg" alt="Price Point Outlet" width="200" height="88" loading="lazy" decoding="async" class="h-10 w-auto object-contain" />
              </a>
              <p class="text-xs sm:text-sm text-white/80 max-w-xs leading-relaxed">${esc(t('ftr_blurb'))}</p>
              <div class="flex flex-wrap items-center gap-2 pt-1">
                <a href="${MAPS_PLACE_URL}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 hover:border-[#00d09c] text-xs font-extrabold text-white transition-colors">${esc(t('ftr_gmaps'))}</a>
                <a href="${FB_PAGE_URL}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 hover:border-[#00d09c] text-xs font-extrabold text-white transition-colors">${esc(t('ftr_fb'))}</a>
                <a href="${YELP_PAGE_URL}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] inline-flex items-center px-3.5 py-2 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 hover:border-[#00d09c] text-xs font-extrabold text-white transition-colors">${esc(t('ftr_yelp'))}</a>
              </div>
            </div>

            <nav aria-label="${lang === 'es' ? 'Compras y Guías' : 'Shop & Guides'}">
              <span class="ppo-footer-heading">${lang === 'es' ? 'Compras y Guías' : 'Shop & Guides'}</span>
              <ul class="ppo-footer-list">
                ${shopLinks.map((item) => `<li><a href="${item.raw ? item.href : routeHref(item.href)}" class="ppo-footer-link">${esc(item.label)}</a></li>`).join('')}
              </ul>
            </nav>

            <nav aria-label="${lang === 'es' ? 'Nuestra Tienda' : 'About & Info'}">
              <span class="ppo-footer-heading">${lang === 'es' ? 'Nuestra Tienda' : 'About & Info'}</span>
              <ul class="ppo-footer-list">
                ${companyLinks.map((item) => `<li><a href="${routeHref(item.href)}" class="ppo-footer-link">${esc(item.label)}</a></li>`).join('')}
              </ul>
            </nav>

            <div class="space-y-2 text-xs">
              <span class="ppo-footer-heading">${esc(t('ftr_storefront'))}</span>
              <p><a href="${MAPS_PLACE_URL}" target="_blank" rel="noopener noreferrer" class="font-bold text-white hover:text-[#00d09c] underline decoration-white/35 underline-offset-4">7521-E Richmond Rd, Williamsburg, VA 23188 ↗</a></p>
              <p><a href="tel:+17575044436" class="font-bold text-white hover:text-[#00d09c]">(757) 504-4436</a></p>
              <p class="leading-relaxed">${esc(footerHoursLine)}</p>
              <p class="text-white/70 leading-relaxed">${esc(footerClosedLine)}</p>
              <p class="pt-0.5">
                <a href="mailto:${['amanda', 'pricepointoutlet.us'].join('@')}" class="inline-flex items-center min-h-[36px] text-[#00d09c] font-bold hover:underline">${['amanda', 'pricepointoutlet.us'].join('@')}</a>
              </p>
            </div>
          </div>

          <div class="ppo-footer-bottom">
            <span>${esc(t('ftr_copy_l'))}</span>
            <a id="footerAltLangLink" href="${alternateLangHref()}" lang="${lang === 'en' ? 'es' : 'en'}" hreflang="${lang === 'en' ? 'es-US' : 'en-US'}" class="min-h-[44px] inline-flex items-center text-[#ffde59] hover:text-[#00d09c] font-bold underline decoration-white/30 underline-offset-4">${esc(t('ftr_alt_lang'))}</a>
            <a href="/portal/" rel="nofollow" class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-full border border-[#00d09c]/60 text-[#00d09c] hover:bg-[#00d09c] hover:text-[#0a2540] font-bold transition-colors"><svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>${esc(t('ftr_portal'))}</a>
            <span>${esc(t('ftr_copy_r'))}</span>
          </div>
        </div>
      </footer>
    `;
    const altLink = document.getElementById('footerAltLangLink');
    if (altLink) {
      altLink.addEventListener('click', (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        const nextLang = lang === 'en' ? 'es' : 'en';
        try { localStorage.setItem(LANG_KEY, nextLang); } catch (_) {}
        if (isStaticLocalizedPage) {
          e.preventDefault();
          window.location.href = alternateLangHref();
          return;
        }
        e.preventDefault();
        lang = nextLang;
        syncUrlWithLang();
        applyAllTranslations();
      });
    }
  }

  function extractImages(entry) {
    const att = entry.attachments?.data?.[0];
    const subs = att?.subattachments?.data;
    if (Array.isArray(subs) && subs.length > 0) {
      const out = [];
      subs.forEach((s) => {
        const u = s?.media?.image?.src;
        if (u && !out.some((x) => x.src === u)) out.push({ src: u });
      });
      if (out.length) return out;
    }
    const one = entry.full_picture || att?.media?.image?.src || '';
    return one ? [{ src: one }] : [];
  }

  function extractPrice(msg) {
    if (!msg) return { text: '', num: null };
    const cleaned = msg.replace(/\b(?:retail|msrp|was|reg(?:ular)?|comp(?:are)?|online|amazon|walmart|target)\s*(?:price|is|:)?\s*\$[0-9]{1,4}(?:\.[0-9]{1,2})?/gi, ' ');
    const matches = cleaned.match(/\$[0-9]{1,4}(?:\.[0-9]{1,2})?(?:\s*(?:each|ea\.?))?/gi);
    if (!matches) return { text: '', num: null };
    const uniq = [];
    matches.forEach((m) => {
      const n = m.trim().replace(/\s+/g, ' ');
      if (!uniq.some((u) => u.toLowerCase() === n.toLowerCase())) uniq.push(n);
    });
    const firstNum = parseFloat((uniq[0] || '').replace(/[^0-9.]/g, '')) || null;
    if (uniq.length === 1) return { text: uniq[0], num: firstNum };
    if (uniq.length === 2) return { text: `${uniq[0]} / ${uniq[1]}`, num: firstNum };
    return { text: '', num: null };
  }

  function hasWords(msg) {
    if (!msg) return false;
    return msg.replace(/\$[0-9]{1,4}(?:\.[0-9]{1,2})?(?:\s*(?:each|ea\.?))?/gi, '').replace(/\bsold\b/gi, '').replace(/[^\p{L}\p{N}]+/gu, '').trim().length > 0;
  }

  function formatPostTimestamps(isoTime) {
    if (!isoTime) return { fullDate: '', ago: '', iso: '' };
    const dt = new Date(isoTime);
    const ms = dt.getTime();
    if (Number.isNaN(ms)) return { fullDate: '', ago: '', iso: '' };

    const locale = lang === 'es' ? 'es-US' : 'en-US';
    const fullDate = dt.toLocaleDateString(locale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    let ago = t('time_just_now');
    try {
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'always' });
      if (diffSec >= 60 && diffSec < 3600) {
        ago = rtf.format(-Math.floor(diffSec / 60), 'minute');
      } else if (diffSec >= 3600 && diffSec < 86400) {
        ago = rtf.format(-Math.floor(diffSec / 3600), 'hour');
      } else if (diffSec >= 86400 && diffSec < 2592000) {
        ago = rtf.format(-Math.floor(diffSec / 86400), 'day');
      } else if (diffSec >= 2592000 && diffSec < 31536000) {
        ago = rtf.format(-Math.floor(diffSec / 2592000), 'month');
      } else if (diffSec >= 31536000) {
        ago = rtf.format(-Math.floor(diffSec / 31536000), 'year');
      }
    } catch (_) {
      const hrs = Math.max(1, Math.floor(diffSec / 3600));
      ago = diffSec < 3600 ? t('time_just_now') : `${hrs} hours ago`;
    }

    return { fullDate, ago, iso: dt.toISOString() };
  }

  function getFilteredPosts() {
    if (feedState === 'loading') return [];
    const source = feedLoaded ? posts : FALLBACK_POSTS;
    let list = [...source];
    if (filter === 'under40') list = list.filter((p) => !p.isSold && p.priceNum !== null && p.priceNum < 40);
    if (filter === 'over40') list = list.filter((p) => !p.isSold && p.priceNum !== null && p.priceNum >= 40);
    if (sortBy === 'low') list.sort((a, b) => (a.priceNum ?? 999999) - (b.priceNum ?? 999999));
    if (sortBy === 'high') list.sort((a, b) => (b.priceNum ?? -1) - (a.priceNum ?? -1));
    return list;
  }

  function announceFeedLoading(message) {
    const statusEl = document.getElementById('showroomFeedStatus');
    if (!statusEl) return;
    if (feedStatusTimer) clearTimeout(feedStatusTimer);
    feedStatusTimer = setTimeout(() => {
      let nextMsg = String(message || '');
      if (nextMsg && nextMsg === lastFeedStatusMsg) nextMsg += '\u00A0';
      lastFeedStatusMsg = nextMsg;
      statusEl.textContent = nextMsg;
    }, 80);
  }

  function clearFeedLoadingStatus() {
    if (feedStatusTimer) {
      clearTimeout(feedStatusTimer);
      feedStatusTimer = null;
    }
    const statusEl = document.getElementById('showroomFeedStatus');
    if (statusEl) statusEl.textContent = '';
  }

  function renderHeroDepartments() {
    const mount = document.getElementById('heroDepartmentsMount');
    if (!mount) return;

    const renderList = (isDup) => `
      <ul ${isDup ? 'aria-hidden="true"' : ''} class="${isDup ? 'dept-v-duplicate' : ''}">
        ${DEPARTMENTS.map((d) => `
          <li class="pb-3 sm:pb-3.5 flex items-center gap-3">
            <span class="w-2 h-2 rounded-full ${d.dot} shrink-0"></span>
            <span class="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-snug">${esc(t(d.key))}</span>
          </li>
        `).join('')}
      </ul>
    `;

    mount.innerHTML = `
      <div class="dept-v-viewport h-[152px] sm:h-[168px]">
        <div class="dept-v-track">
          ${renderList(false)}
          ${renderList(true)}
        </div>
      </div>
    `;
  }

  function renderShowroomFeed() {
    const toolbar = document.getElementById('showroomToolbar');
    const grid = document.getElementById('showroomGrid');
    if (!toolbar || !grid) return;

    const isLoading = feedState === 'loading';
    const source = isLoading ? [] : feedLoaded ? posts : FALLBACK_POSTS;
    const counts = isLoading
      ? { all: null, under40: null, over40: null }
      : {
          all: source.length,
          under40: source.filter((p) => !p.isSold && p.priceNum !== null && p.priceNum < 40).length,
          over40: source.filter((p) => !p.isSold && p.priceNum !== null && p.priceNum >= 40).length
        };

    const chips = [
      ['all', t('flt_all'), counts.all],
      ['under40', t('flt_u40'), counts.under40],
      ['over40', t('flt_o40'), counts.over40]
    ].map(([id, label, c]) => {
      const on = filter === id;
      const countBadge = c === null ? '' : ` <span class="opacity-70 ml-0.5">${c}</span>`;
      return `<button type="button" data-filter="${id}" ${isLoading ? 'disabled' : ''} class="min-h-[44px] px-4 py-2 rounded-full text-xs sm:text-sm font-extrabold transition-all ${on ? 'bg-[#0a2540] text-[#ffde59] shadow-sm' : 'bg-white text-[#0a2540] border border-[#0a2540]/15 hover:border-[#ff1fa9]'}">${esc(label)}${countBadge}</button>`;
    }).join('');

    toolbar.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">${chips}</div>
      <div class="flex items-center">
        <select id="floorSortSelect" aria-label="Sort floor items" ${isLoading ? 'disabled' : ''} class="min-h-[44px] px-4 py-1.5 rounded-full bg-white border border-[#0a2540]/15 text-xs sm:text-sm font-extrabold text-[#0a2540]">
          <option value="newest" ${sortBy === 'newest' ? 'selected' : ''}>${esc(t('srt_new'))}</option>
          <option value="low" ${sortBy === 'low' ? 'selected' : ''}>${esc(t('srt_low'))}</option>
          <option value="high" ${sortBy === 'high' ? 'selected' : ''}>${esc(t('srt_high'))}</option>
        </select>
      </div>
    `;

    if (isLoading) {
      grid.classList.add('ppo-skeleton');
      grid.setAttribute('aria-busy', 'true');
      grid.setAttribute('inert', '');
      grid.setAttribute('aria-hidden', 'true');
      announceFeedLoading(t('sr_syncing'));

      const skelCard = `
        <article class="relative rounded-3xl bg-white overflow-hidden flex flex-col border border-[#0a2540]/12 shadow-sm">
          <div class="ambient-stage aspect-[4/4.5] p-2.5">
            <img src="/assets/logo.svg" alt="" width="400" height="450" decoding="async" class="ambient-fg rounded-2xl" />
          </div>
          <div class="p-4 flex-1 flex flex-col justify-between">
            <div class="space-y-2">
              <p data-skel-meta class="text-[11px] font-bold">Loading date</p>
              <p data-skel-body class="text-xs sm:text-sm font-bold leading-relaxed">Loading live showroom arrivals from Price Point Outlet Facebook feed.</p>
            </div>
            <div class="mt-3 pt-2.5 border-t border-[#0a2540]/08 text-[11px] leading-snug font-semibold space-y-1">
              <p data-skel-foot>In store purchase only.</p>
              <p data-skel-foot>Limited Quantities. No holds.</p>
            </div>
          </div>
        </article>
      `;
      grid.innerHTML = skelCard.repeat(4);
      return;
    }

    clearFeedLoadingStatus();
    grid.removeAttribute('aria-busy');
    grid.removeAttribute('inert');
    grid.removeAttribute('aria-hidden');

    const list = getFilteredPosts();

    if (!list.length) {
      grid.innerHTML = `<div class="col-span-full rounded-3xl bg-white border border-[#0a2540]/10 py-14 px-6 text-center text-sm font-bold text-[#0a2540]/75">${esc(t('sr_empty'))}</div>`;
    } else {
      grid.innerHTML = list.map((p, idx) => {
        const totalImgs = p.images.length || 1;
        const activeIdx = Math.min(p.activeIdx || 0, totalImgs - 1);
        const cover = p.images[activeIdx]?.src || '/assets/mascot.jpg';
        const ts = formatPostTimestamps(p.time);
        const text = getPostMessage(p);
        const cleanAlt = (text || '').replace(/\s+/g, ' ').trim().slice(0, 110) || 'Price Point Outlet Williamsburg showroom deal';
        return `
          <article data-card-idx="${idx}" class="group relative rounded-3xl bg-white overflow-hidden flex flex-col transition-all duration-300 border border-[#0a2540]/12 shadow-sm hover:shadow-xl hover:-translate-y-1 cursor-pointer">
            <div class="ambient-stage aspect-[4/4.5] p-2.5">
              <img data-card-bg src="${esc(cover)}" alt="" aria-hidden="true" loading="lazy" decoding="async" class="ambient-bg" />
              <img data-card-fg src="${esc(cover)}" alt="${esc(cleanAlt)}" loading="lazy" decoding="async" class="ambient-fg rounded-2xl" />

              ${totalImgs > 1 ? `
                <button type="button" data-cycle-card="${idx}" data-cycle-dir="-1" aria-label="${esc(t('card_prev_photo'))}" class="absolute left-2.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0a2540]/80 hover:bg-[#ff1fa9] text-white border border-white/35 shadow-lg backdrop-blur-md flex items-center justify-center transition-colors">
                  <i data-lucide="chevron-left" class="w-5 h-5"></i>
                </button>
                <button type="button" data-cycle-card="${idx}" data-cycle-dir="1" aria-label="${esc(t('card_next_photo'))}" class="absolute right-2.5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0a2540]/80 hover:bg-[#ff1fa9] text-white border border-white/35 shadow-lg backdrop-blur-md flex items-center justify-center transition-colors">
                  <i data-lucide="chevron-right" class="w-5 h-5"></i>
                </button>
                <span data-card-counter class="absolute bottom-3 left-3 z-20 px-2.5 py-1 rounded-full bg-[#0a2540]/90 backdrop-blur-md text-white text-[11px] font-extrabold pointer-events-none">
                  ${activeIdx + 1} / ${totalImgs}
                </span>
              ` : ''}

              ${p.price ? `
                <span class="price-pizzazz-badge font-display text-lg sm:text-xl leading-none">
                  <svg viewBox="0 0 16 16" class="w-3.5 h-3.5 text-[#ffde59] shrink-0" fill="currentColor" aria-hidden="true">
                    <path d="M8 0l2.1 5.4L16 8l-5.9 2.6L8 16l-2.1-5.4L0 8l5.9-2.6L8 0z"/>
                  </svg>
                  <span>${esc(p.price)}</span>
                </span>
              ` : ''}

              ${p.isSold ? `
                <div class="absolute inset-0 z-20 bg-[#0a2540]/75 backdrop-blur-[2px] flex items-center justify-center pointer-events-none">
                  <span class="px-4 py-1.5 rounded-full bg-[#ffde59] text-[#0a2540] border-2 border-[#0a2540] font-display text-xs uppercase tracking-widest">${esc(t('card_sold'))}</span>
                </div>
              ` : ''}
            </div>

            <div class="p-4 flex-1 flex flex-col justify-between">
              <div>
                ${ts.fullDate ? `
                  <div class="flex items-center justify-between gap-2 text-[11px] font-bold text-[#0a2540]/65 mb-2">
                    <time datetime="${esc(ts.iso)}">${esc(ts.fullDate)}</time>
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#00d09c]/15 text-[#0a2540] font-extrabold">
                      <span class="w-1.5 h-1.5 rounded-full bg-[#00d09c]"></span>
                      <span>${esc(ts.ago)}</span>
                    </span>
                  </div>
                ` : ''}
                <a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('card_open_fb'))}" class="stretched-card-link focus:outline-none">
                  ${hasWords(text)
                    ? `<p class="text-xs sm:text-sm font-bold text-[#0a2540] whitespace-pre-line line-clamp-4 leading-relaxed">${esc(text)}</p>`
                    : `<p class="text-xs font-extrabold text-[#0a2540]/80">${esc(t('card_posted'))}: <span class="text-[#0a2540]">${esc(p.price || text)}</span></p>`
                  }
                </a>
              </div>

              <div class="mt-3 pt-2.5 border-t border-[#0a2540]/08 text-[11px] leading-snug text-[#0a2540]/65 font-semibold space-y-0.5">
                <p>${esc(t('card_foot_l1'))}</p>
                <p>${esc(t('card_foot_l2'))}</p>
                <p>${esc(t('card_foot_l3_a'))}<a href="${routeHref('/visit#directions')}" class="relative z-30 font-extrabold text-[#0a2540] underline decoration-[#00d09c] decoration-2 underline-offset-2 hover:text-[#ff1fa9] hover:decoration-[#ff1fa9] transition-colors">${esc(t('card_foot_link'))}</a>${esc(t('card_foot_l3_b'))}</p>
              </div>
            </div>
          </article>
        `;
      }).join('');
    }

    const sortEl = document.getElementById('floorSortSelect');
    if (sortEl) {
      sortEl.addEventListener('change', (ev) => {
        sortBy = ev.target.value;
        renderShowroomFeed();
      });
    }

    if (window.lucide) window.lucide.createIcons();
  }

  function cycleCardPhoto(cardIdx, dir) {
    const list = getFilteredPosts();
    const item = list[cardIdx];
    if (!item || !item.images || item.images.length <= 1) return;

    const total = item.images.length;
    item.activeIdx = ((item.activeIdx || 0) + dir + total) % total;
    const nextSrc = item.images[item.activeIdx]?.src;
    if (!nextSrc) return;

    const cardEl = document.querySelector(`[data-card-idx="${cardIdx}"]`);
    if (!cardEl) return;
    const fg = cardEl.querySelector('[data-card-fg]');
    const bg = cardEl.querySelector('[data-card-bg]');
    const counter = cardEl.querySelector('[data-card-counter]');
    if (fg) fg.src = nextSrc;
    if (bg) bg.src = nextSrc;
    if (counter) counter.textContent = `${item.activeIdx + 1} / ${total}`;
  }

  function renderStarRow(starCount) {
    const n = Math.max(4, Math.min(5, Math.round(starCount || 5)));
    let out = '';
    for (let i = 0; i < 5; i++) {
      const filled = i < n;
      out += `<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" class="w-4 h-4 ${filled ? 'text-[#F59E0B]' : 'text-[#0a2540]/15'}"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"/></svg>`;
    }
    return out;
  }

  function renderReviewsPage() {
    const grid = document.getElementById('reviewsGrid');
    const moreWrap = document.getElementById('reviewsLoadMoreWrap');
    const scoreEl = document.getElementById('reviewsHeroScore');
    if (!grid) return;

    const sourceList = reviewsLoaded ? reviewItems : FALLBACK_REVIEWS;
    if (scoreEl) {
      scoreEl.textContent = `${Number(revOverallScore || 4.95).toFixed(2).replace(/\.00$/, '.0')} / 5`;
    }
    const combinedTotalEl = document.getElementById('reviewsCombinedTotalVal');
    const combinedSum = (revSourcesMeta.fbTotal || 0) + (revSourcesMeta.ggTotal || 0);
    if (combinedTotalEl && combinedSum > 0) {
      combinedTotalEl.textContent = String(combinedSum);
    }
    const fbBadgeEl = document.getElementById('reviewsFbBadge');
    const ggBadgeEl = document.getElementById('reviewsGgBadge');
    if (fbBadgeEl && revSourcesMeta.fbTotal > 0) {
      const s = typeof revSourcesMeta.fbRating === 'number' ? ` ${revSourcesMeta.fbRating.toFixed(1)}★` : '';
      fbBadgeEl.textContent = `Facebook${s} (${revSourcesMeta.fbTotal})`;
    }
    if (ggBadgeEl && revSourcesMeta.ggTotal > 0) {
      const s = typeof revSourcesMeta.ggRating === 'number' ? ` ${revSourcesMeta.ggRating.toFixed(1)}★` : '';
      ggBadgeEl.textContent = `Google${s} (${revSourcesMeta.ggTotal})`;
    }

    const filtered = [...sourceList].sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

    const visible = filtered.slice(0, revLimit);
    grid.innerHTML = visible.map((r) => {
      const ts = formatPostTimestamps(r.createdAt);
      const isGoogle = r.source === 'google';
      const authorName = r.author || (isGoogle ? t('rv_verified_gg') : t('rv_verified_fb'));
      const sourceBadge = isGoogle
        ? `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F2F5F9] border border-[#0a2540]/15 text-[11px] font-extrabold text-[#0a2540]">Google · ${r.stars}.0★</span>`
        : `<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#00d09c]/15 text-[11px] font-extrabold text-[#0a2540]">Facebook · ${esc(t('rv_recommends'))}</span>`;

      return `
        <article class="rounded-3xl bg-white border-2 border-[#0a2540]/12 hover:border-[#00d09c] p-6 shadow-sm hover:shadow-lg transition-all flex flex-col justify-between">
          <div class="space-y-4">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-0.5" aria-label="${r.stars} out of 5 stars">
                ${renderStarRow(r.stars)}
              </div>
              ${sourceBadge}
            </div>

            <p class="text-sm text-[#0a2540] font-medium leading-relaxed whitespace-pre-line">“${esc(r.text)}”</p>
          </div>

          <div class="mt-5 pt-3.5 border-t border-[#0a2540]/10 flex items-center justify-between gap-3 text-xs">
            <div class="min-w-0">
              <p class="font-extrabold text-[#0a2540] truncate">${esc(authorName)}</p>
              ${ts.fullDate ? `<time datetime="${esc(ts.iso)}" class="text-[11px] font-semibold text-[#0a2540]/60">${esc(ts.fullDate)}</time>` : ''}
            </div>
            <a href="${esc(r.url || FB_REVIEWS_URL)}" target="_blank" rel="noopener noreferrer" class="min-h-[44px] inline-flex items-center shrink-0 font-extrabold text-[#0a2540] underline decoration-[#00d09c] decoration-2 underline-offset-4 hover:text-[#ff1fa9] hover:decoration-[#ff1fa9] transition-colors">
              ${esc(t('rv_view_src'))}
            </a>
          </div>
        </article>
      `;
    }).join('');

    if (moreWrap) {
      moreWrap.classList.toggle('hidden', filtered.length <= revLimit);
    }

    if (window.lucide) window.lucide.createIcons();
  }

  function applyAllTranslations() {
    document.documentElement.lang = lang;
    renderHeader();
    renderFooter();
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const k = el.getAttribute('data-i18n');
      const val = t(k);
      if (val) el.textContent = val;
    });
    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const k = el.getAttribute('data-i18n-placeholder');
      const val = t(k);
      if (val) el.setAttribute('placeholder', val);
    });
    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const k = el.getAttribute('data-i18n-title');
      const val = t(k);
      if (val) el.setAttribute('title', val);
    });
    document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
      const k = el.getAttribute('data-i18n-alt');
      const val = t(k);
      if (val) el.setAttribute('alt', val);
    });
    document.querySelectorAll('main a[href^="/"]').forEach((a) => {
      const raw = a.getAttribute('data-en-href') || a.getAttribute('href') || '/';
      const base = raw.replace(/^\/es(?=\/|$)/, '') || '/';
      a.setAttribute('data-en-href', base);
      a.setAttribute('href', routeHref(base));
    });
    if (activePage === 'showroom') {
      renderHeroDepartments();
      renderShowroomFeed();
      renderShowroomGbpMedia();
    } else if (activePage === 'reviews') {
      renderReviewsPage();
    } else if (activePage === 'visit') {
      renderVisitGbpEnhancements();
    } else if (activePage === 'how-we-do-it') {
      renderFaqGbpQna();
    }
    applyGbpLiveSchedule();
    if (window.lucide) {
      window.lucide.createIcons();
    }
    window.dispatchEvent(new CustomEvent('ppo:langchange', { detail: { lang } }));
  }

  function buildHoursBoardRow(lineStr, isClosed) {
    const raw = String(lineStr || '').trim();
    const sepIdx = raw.indexOf(':');
    const dayLabel = sepIdx > -1 ? raw.slice(0, sepIdx).trim() : raw;
    const timeLabel = sepIdx > -1 ? raw.slice(sepIdx + 1).trim() : '';

    const row = document.createElement('div');
    row.className = 'vs-hours-row';

    const dayWrap = document.createElement('span');
    dayWrap.className = 'vs-hours-day';

    const dot = document.createElement('span');
    dot.className = isClosed ? 'vs-hours-dot vs-hours-dot--closed' : 'vs-hours-dot vs-hours-dot--open';
    dot.setAttribute('aria-hidden', 'true');

    const dayText = document.createElement('span');
    dayText.textContent = dayLabel;
    dayWrap.append(dot, dayText);
    row.appendChild(dayWrap);

    if (timeLabel) {
      const pill = document.createElement('span');
      pill.className = isClosed ? 'vs-hours-pill vs-hours-pill--closed' : 'vs-hours-pill vs-hours-pill--open';
      pill.textContent = timeLabel;
      row.appendChild(pill);
    }
    return row;
  }

  function applyGbpLiveSchedule() {
    const h = gbpSyncData && gbpSyncData.hours && gbpSyncData.hours.ok ? gbpSyncData.hours : null;
    const fullSched = h && h.schedule ? h.schedule : null;
    const sched = fullSched && fullSched[lang] ? fullSched[lang] : null;
    if (!sched) return;

    const seWrap = document.getElementById('suiteEHoursLines');
    if (seWrap && Array.isArray(sched.suiteELines) && sched.suiteELines.length) {
      const lineNodes = sched.suiteELines.map((line) => buildHoursBoardRow(line, false));
      seWrap.replaceChildren(...lineNodes);
    }

    const liveTextMap = {
      vs_contact_phone_lbl: sched.phoneLabel,
      faq_q4: sched.faqQ4,
      faq_a4: sched.faqA4,
      jb_r1_dept: sched.jobsR1Dept,
      jb_r2_dept: sched.jobsR2Dept
    };
    Object.entries(liveTextMap).forEach(([key, val]) => {
      if (!val) return;
      document.querySelectorAll(`[data-i18n="${key}"]`).forEach((el) => {
        el.textContent = val;
      });
    });

    if (Array.isArray(fullSched.schemaSpecs) && fullSched.schemaSpecs.length) {
      document.querySelectorAll('script[type="application/ld+json"]').forEach((scriptEl) => {
        try {
          const parsed = JSON.parse(scriptEl.textContent || '');
          const graph = Array.isArray(parsed['@graph']) ? parsed['@graph'] : [parsed];
          let changed = false;
          graph.forEach((node) => {
            if (!node || typeof node !== 'object') return;
            if (node['@type'] === 'OutletStore') {
              node.openingHoursSpecification = fullSched.schemaSpecs;
              changed = true;
            } else if (node['@type'] === 'FAQPage' && Array.isArray(node.mainEntity) && node.mainEntity[3] && sched.faqQ4 && sched.faqA4) {
              node.mainEntity[3].name = sched.faqQ4;
              node.mainEntity[3].acceptedAnswer = { '@type': 'Answer', text: sched.faqA4 };
              changed = true;
            }
          });
          if (changed) {
            scriptEl.textContent = JSON.stringify(parsed);
          }
        } catch (_) {}
      });
    }
  }

  function formatIsoDateLabel(isoDateStr, includeWeekday) {
    if (!isoDateStr) return '';
    const parts = String(isoDateStr).split('-');
    if (parts.length !== 3) return isoDateStr;
    const dt = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    if (Number.isNaN(dt.getTime())) return isoDateStr;
    const opts = {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    };
    if (includeWeekday) opts.weekday = 'short';
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-US' : 'en-US', opts).format(dt);
  }

  function renderShowroomGbpMedia() {
    if (!gbpSyncData) return;
    const mediaSec = document.getElementById('gbpMediaSection');
    const mediaGrid = document.getElementById('gbpMediaGrid');
    const mediaLink = document.getElementById('gbpMediaMapsLink');
    const mediaItems = gbpSyncData.media && Array.isArray(gbpSyncData.media.items) ? gbpSyncData.media.items : [];

    if (mediaLink && gbpSyncData.hours && gbpSyncData.hours.mapsUri) {
      mediaLink.href = gbpSyncData.hours.mapsUri;
    }

    if (mediaSec && mediaGrid) {
      if (mediaItems.length > 0) {
        const mapsHref = (gbpSyncData.hours && gbpSyncData.hours.mapsUri) || MAPS_PLACE_URL;
        mediaGrid.innerHTML = mediaItems
          .slice(0, 8)
          .map((m, idx) => {
            const altText = m.description || `Price Point Outlet Williamsburg Suite E showroom photo ${idx + 1}`;
            return `
              <a
                href="${esc(mapsHref)}"
                target="_blank"
                rel="noopener noreferrer"
                class="group block rounded-2xl overflow-hidden border-2 border-[#0a2540]/15 hover:border-[#00d09c] bg-[#F4F6F9] aspect-[4/3] shadow-sm transition-all"
              >
                <img
                  src="${esc(m.url)}"
                  alt="${esc(altText)}"
                  loading="lazy"
                  decoding="async"
                  referrerpolicy="no-referrer"
                  class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </a>
            `;
          })
          .join('');
        mediaSec.hidden = false;
      } else {
        mediaSec.hidden = true;
      }
    }
  }

  function getHolidayMetaForDate(isoDateStr) {
    const mmdd = String(isoDateStr || '').slice(5);
    if (mmdd === '12-21' || mmdd === '12-22' || mmdd === '12-23') {
      return { tag: t('vs_spec_tag_bonus'), tagClass: 'vs-holiday-tag', rowClass: '', isXmas: false, isFestive: true };
    }
    if (mmdd === '12-24') {
      return { tag: t('vs_spec_tag_xeve'), tagClass: 'vs-holiday-tag vs-holiday-tag--eve', rowClass: 'vs-holiday-row--highlight', isXmas: false, isFestive: true };
    }
    if (mmdd === '12-25') {
      return { tag: t('vs_spec_tag_xmas'), tagClass: 'vs-holiday-tag vs-holiday-tag--xmas', rowClass: 'vs-holiday-row--closed', isXmas: true, isFestive: true };
    }
    if (mmdd === '12-31') {
      return { tag: t('vs_spec_tag_nyeve'), tagClass: 'vs-holiday-tag vs-holiday-tag--eve', rowClass: 'vs-holiday-row--highlight', isXmas: false, isFestive: true };
    }
    if (mmdd === '01-01') {
      return { tag: t('vs_spec_tag_nyday'), tagClass: 'vs-holiday-tag vs-holiday-tag--eve', rowClass: 'vs-holiday-row--highlight', isXmas: false, isFestive: true };
    }
    const month = mmdd.slice(0, 2);
    return { tag: '', tagClass: '', rowClass: '', isXmas: false, isFestive: month === '12' || month === '01' };
  }

  function renderVisitGbpEnhancements() {
    if (!gbpSyncData) return;

    const specWrap = document.getElementById('gbpSpecialHoursNotice');
    const specList = document.getElementById('gbpSpecialHoursList');
    const specIcon = document.getElementById('gbpSpecialHoursIcon');
    const specTitle = document.getElementById('gbpSpecialHoursTitle');
    const specFoot = document.getElementById('gbpSpecialHoursFoot');
    const upcoming = gbpSyncData.hours && Array.isArray(gbpSyncData.hours.upcomingSpecial)
      ? gbpSyncData.hours.upcomingSpecial
      : [];

    if (specWrap && specList) {
      if (upcoming.length > 0) {
        let hasWinterFestive = false;
        let hasPre26Dec = false;

        specList.innerHTML = upcoming
          .map((sp) => {
            const singleDay = !sp.endDate || sp.endDate === sp.startDate;
            const startLbl = formatIsoDateLabel(sp.startDate, singleDay);
            const endLbl = !singleDay ? ` – ${formatIsoDateLabel(sp.endDate, false)}` : '';
            const meta = singleDay ? getHolidayMetaForDate(sp.startDate) : { tag: '', tagClass: '', rowClass: '', isXmas: false, isFestive: false };
            if (meta.isFestive) hasWinterFestive = true;
            const mmdd = String(sp.startDate || '').slice(5);
            if (mmdd >= '12-15' && mmdd <= '12-25') hasPre26Dec = true;

            const hrsLbl = sp.closed
              ? (meta.isXmas ? t('vs_spec_closed_xmas') : t('vs_spec_closed'))
              : (sp.hoursText || '');
            const rowModifier = sp.closed ? 'vs-holiday-row--closed' : meta.rowClass;
            const pillModifier = sp.closed ? 'vs-holiday-hours-pill--closed' : '';
            const tagHtml = meta.tag ? `<span class="${meta.tagClass}">${esc(meta.tag)}</span>` : '';

            return `<li class="vs-holiday-row ${rowModifier}">
              <span class="vs-holiday-date-group">
                <span class="vs-holiday-date">${esc(startLbl + endLbl)}</span>
                ${tagHtml}
              </span>
              <span class="vs-holiday-hours-pill ${pillModifier}">${esc(hrsLbl)}</span>
            </li>`;
          })
          .join('');

        specWrap.setAttribute('data-festive', hasWinterFestive ? 'true' : 'false');
        if (specIcon) specIcon.textContent = hasWinterFestive ? '🎄' : '📅';
        if (specTitle) specTitle.textContent = hasWinterFestive ? t('vs_spec_kicker_festive') : t('vs_spec_kicker');
        if (specFoot) {
          if (hasWinterFestive) {
            specFoot.textContent = hasPre26Dec ? t('vs_spec_foot_pre26') : t('vs_spec_foot_post25');
            specFoot.hidden = false;
          } else {
            specFoot.hidden = true;
          }
        }
        specWrap.hidden = false;
      } else {
        specWrap.hidden = true;
      }
    }
  }

  function renderFaqGbpQna() {
    const grid = document.getElementById('shopperFaqGrid');
    if (!grid || !gbpSyncData || !gbpSyncData.qna || !Array.isArray(gbpSyncData.qna.items)) return;

    grid.querySelectorAll('[data-gbp-qna="1"]').forEach((el) => el.remove());

    gbpSyncData.qna.items.forEach((item) => {
      if (!item || !item.question || !item.answer) return;
      const details = document.createElement('details');
      details.setAttribute('data-gbp-qna', '1');
      details.className =
        'group rounded-2xl bg-[#F8FAFC] border border-[#0a2540]/12 p-5 open:bg-white open:shadow-sm transition-all';
      details.innerHTML = `
        <summary class="cursor-pointer list-none flex items-center justify-between gap-3 font-extrabold text-sm sm:text-base text-[#0a2540]">
          <span class="space-y-1">
            <span class="inline-block px-2 py-0.5 rounded-full bg-[#00d09c]/20 text-[10px] font-extrabold uppercase tracking-wider text-[#0a2540]">${esc(t('faq_gbp_badge'))}</span>
            <span class="block">${esc(item.question)}</span>
          </span>
          <span class="w-6 h-6 rounded-full bg-[#0a2540]/10 text-[#0a2540] flex items-center justify-center text-xs shrink-0 group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
        </summary>
        <p class="mt-3 text-xs sm:text-sm text-[#0a2540]/80 leading-relaxed font-medium">${esc(item.answer)}</p>
      `;
      grid.appendChild(details);
    });
  }

  document.addEventListener('click', (e) => {
    const cycleBtn = e.target.closest('[data-cycle-card]');
    if (cycleBtn) {
      e.preventDefault();
      e.stopPropagation();
      const idx = parseInt(cycleBtn.getAttribute('data-cycle-card'), 10) || 0;
      const dir = parseInt(cycleBtn.getAttribute('data-cycle-dir'), 10) || 1;
      cycleCardPhoto(idx, dir);
      return;
    }
    const fb = e.target.closest('[data-filter]');
    if (fb) {
      filter = fb.getAttribute('data-filter');
      renderShowroomFeed();
      return;
    }
    if (e.target.closest('#reviewsLoadMoreBtn')) {
      revLimit += 12;
      renderReviewsPage();
    }
  });

  window.PPO_GET_REVIEWS = function () {
    return reviewsLoaded && reviewItems.length ? reviewItems : FALLBACK_REVIEWS;
  };
  window.PPO_GET_LANG = function () {
    return lang;
  };
  window.PPO_T = t;

  function initSite() {
    const lucideScript = document.querySelector('script[src*="lucide"]');
    if (lucideScript && !window.lucide) {
      lucideScript.addEventListener(
        'load',
        () => {
          if (window.lucide) window.lucide.createIcons();
        },
        { once: true }
      );
    }

    applyAllTranslations();

    document.querySelectorAll('main a[href^="/"]').forEach((a) => {
      const raw = a.getAttribute('data-en-href') || a.getAttribute('href') || '/';
      const base = raw.replace(/^\/es(?=\/|$)/, '') || '/';
      a.setAttribute('data-en-href', base);
      a.setAttribute('href', routeHref(base));
    });
    // Live Google Business Profile sync across all pages (store hours, open/special status pill, Visit photos, FAQ Q&A)
    const navEntry =
      window.performance && typeof window.performance.getEntriesByType === 'function'
        ? window.performance.getEntriesByType('navigation')[0]
        : null;
    const isReload = Boolean(navEntry && navEntry.type === 'reload');

    if (!gbpSyncFresh || isReload) {
      fetch('/api/gbp-sync')
        .then((r) => r.json())
        .then((d) => {
          if (d && d.configured && d.ok) {
            gbpSyncData = d;
            gbpSyncFresh = true;
            try {
              sessionStorage.setItem(GBP_CACHE_KEY, JSON.stringify({ ts: Date.now(), data: d }));
            } catch (_) {}
            renderHeader();
            renderFooter();
            applyGbpLiveSchedule();
            if (activePage === 'showroom') renderShowroomGbpMedia();
            if (activePage === 'visit') renderVisitGbpEnhancements();
            if (activePage === 'how-we-do-it') renderFaqGbpQna();
            if (window.lucide) window.lucide.createIcons();
          }
        })
        .catch(() => {});
    }

    if (activePage === 'showroom') {
      fetch('/api/fb-feed')
        .then((r) => r.json())
        .then((d) => {
          if (d && d.configured && d.ok !== false && Array.isArray(d.data)) {
            const parsed = d.data.map((e) => {
              const msg = (e.message || '').trim();
              const pr = extractPrice(msg);
              return {
                msg,
                price: pr.text,
                priceNum: pr.num,
                isSold: /\bsold\b/i.test(msg),
                images: extractImages(e),
                url: e.permalink_url || FB_PAGE_URL,
                time: e.created_time
              };
            }).filter((p) => p.msg || p.images.length);

            if (parsed.length) {
              posts = parsed;
              feedLoaded = true;
              feedState = 'live';
              try {
                sessionStorage.setItem(FB_CACHE_KEY, JSON.stringify({ ts: Date.now(), posts: parsed }));
              } catch (_) {}
              renderShowroomFeed();
              if (!feedTimerStarted) {
                feedTimerStarted = true;
                setInterval(() => {
                  if (feedLoaded) renderShowroomFeed();
                }, 60000);
              }
              return;
            }
          }
          if (!feedLoaded) {
            feedState = 'fallback';
            renderShowroomFeed();
          }
        })
        .catch(() => {
          if (!feedLoaded) {
            feedState = 'fallback';
            renderShowroomFeed();
          }
        });
    } else if (activePage === 'reviews') {
      fetch('/api/reviews')
        .then((r) => r.json())
        .then((d) => {
          if (d && d.ok && Array.isArray(d.data) && d.data.length) {
            // Double-guard client side: strictly >= 4 stars
            const valid = d.data.filter((r) => (typeof r.stars === 'number' ? r.stars >= 4 : true) && r.text);
            if (valid.length) {
              reviewItems = valid;
              reviewsLoaded = true;
              window.PPO_REVIEWS_LOADED = true;
              const fbRating = d.sources?.facebook?.overallRating;
              const fbTotal = d.sources?.facebook?.totalCount || d.sources?.facebook?.count || 0;
              const ggRating = d.sources?.google?.overallRating;
              const ggTotal = d.sources?.google?.totalCount || d.sources?.google?.count || 0;
              revSourcesMeta = { fbRating, fbTotal, ggRating, ggTotal };
              if (d.combinedStats && typeof d.combinedStats.overallRating === 'number') {
                revOverallScore = d.combinedStats.overallRating;
                window.PPO_REVIEWS_STATS = d.combinedStats;
              } else if (typeof fbRating === 'number' && typeof ggRating === 'number' && fbTotal + ggTotal > 0) {
                revOverallScore = (fbRating * fbTotal + ggRating * ggTotal) / (fbTotal + ggTotal);
              } else if (typeof ggRating === 'number') {
                revOverallScore = ggRating;
              } else if (typeof fbRating === 'number') {
                revOverallScore = fbRating;
              }
              renderReviewsPage();
              window.dispatchEvent(new CustomEvent('ppo:reviewsready', { detail: { items: reviewItems } }));
            }
          }
        })
        .catch(() => {});
    } else if (activePage === 'wholesale') {
      const wpForm = document.getElementById('wholesaleInquiryForm');
      const wpBtn = document.getElementById('wpSubmitBtn');
      const wpBtnText = document.getElementById('wpSubmitText');
      const wpStatus = document.getElementById('wpFormStatus');
      if (wpForm && wpBtn && wpBtnText && wpStatus) {
        wpForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const fd = new FormData(wpForm);
          const name = String(fd.get('name') || '').trim();
          const biz = String(fd.get('business') || '').trim();
          const email = String(fd.get('email') || '').trim();
          const phone = String(fd.get('phone') || '').trim();
          const details = String(fd.get('message') || '').trim();
          const _honey = String(fd.get('_honey') || '').trim();

          if (!name || !email || !details) {
            wpStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#b91c1c] bg-red-50 border border-red-200';
            wpStatus.textContent = t('vs_msg_err_fields');
            wpStatus.hidden = false;
            return;
          }

          wpBtn.disabled = true;
          wpBtn.classList.add('opacity-50');
          wpBtnText.textContent = t('vs_msg_sending');
          wpStatus.hidden = true;

          const composedMessage = `[WHOLESALE PALLET INQUIRY — SUITE 9]\n${biz ? `Business / Channel: ${biz}\n` : ''}${details}`;
          try {
            const res = await fetch('/api/contact', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name, email, phone, message: composedMessage, _honey })
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
              wpForm.reset();
              wpStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#0a2540] bg-[#00d09c]/20 border border-[#00d09c]';
              wpStatus.textContent = t('wp_f_ok');
              wpStatus.hidden = false;
            } else {
              wpStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#b91c1c] bg-red-50 border border-red-200';
              wpStatus.textContent = t('vs_msg_err_send');
              wpStatus.hidden = false;
            }
          } catch (_) {
            wpStatus.className = 'text-xs font-bold rounded-xl px-3.5 py-2.5 text-[#b91c1c] bg-red-50 border border-red-200';
            wpStatus.textContent = t('vs_msg_err_send');
            wpStatus.hidden = false;
          } finally {
            wpBtn.disabled = false;
            wpBtn.classList.remove('opacity-50');
            wpBtnText.textContent = t('wp_f_btn');
          }
        });
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSite);
  } else {
    initSite();
  }
})();
