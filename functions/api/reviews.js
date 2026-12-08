const DEFAULT_PAGE_ID = '831836733344598';
const FB_PUBLIC_REVIEWS_URL = 'https://www.facebook.com/profile.php?id=61581888696342&sk=reviews';
const GOOGLE_MAPS_PLACE_URL =
  'https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu';

/* BEGIN_GOOGLE_SEED */
const GOOGLE_SEED_REVIEWS = [
  {
    "id": "gg_seed_16",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Hatie R",
    "text": "I discovered Price Point Outlet in Williamsburg about six weeks ago, and I seriously wish I had found this place sooner! I’ve been going back almost every week since because the deals are just too good to pass up!\n\nThe owner is incredibly knowledgeable, friendly, and polite, and she makes every visit a great experience. You really never know what amazing deals you’re going to find!\n\nThe pictures are from today’s haul of Amazon mystery boxes, which we’re saving to open as a family on Christmas morning! We’re so excited to see what’s inside!\n\nAnd if you haven’t checked out their LEGO selection, you’re missing out! The discounts are incredible!\n\nI can’t recommend this place enough! Definitely worth stopping by, but be warned, once you go, you’ll want to keep coming back! 😊",
    "createdAt": "2026-11-13T21:17:23.312693Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_20",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Irene Nottingham",
    "text": "Great prices and great customer service! Owner remembered me and our conversation.  I've been in a few times and have bragged to people about this store and my great purchases.",
    "createdAt": "2026-09-01T00:32:39.755587Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_21",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Stacy Masters",
    "text": "The owner is so friendly and helpful and the prices are great. The location is very convenient to me. Visiting this store is like a treasure hunt every time. You just never know what you may find!",
    "createdAt": "2026-08-26T09:53:45.210566Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_18",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Jabeezy83",
    "text": "1st time visiting this store. I discovered it on fb marketplace. They have plenty of nice products to choose from. Prices are great the owner is friendly and helpful. Definitely check it out.",
    "createdAt": "2026-08-16T16:04:44.531388Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_22",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Tori Mathers",
    "text": "Great place with great people and awesome finds",
    "createdAt": "2026-08-07T21:01:04.194285Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_26",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Stefaniee aka Consuella",
    "text": "If you love bargain shopping, Price Point Outlet on Richmond Road in Williamsburg is definitely worth a visit! It has the fun “treasure hunt” feel of a bin store, but with a unique twist. Along with $1, $2, $3, and $5 bins, they offer a huge selection of items priced 40–70% off retail.\n\nI found a high-quality steam cleaner at an amazing price and saw everything from furniture, home décor, dishes, bedding, clothing, electronics, artwork, sporting goods, and automotive items.\n\nYou never know what you’ll find, so take your time and browse. If you enjoy outlets, discount stores, or bin shopping, I highly recommend stopping by. You may leave with an incredible deal!",
    "createdAt": "2026-06-30T21:47:51.355286Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_27",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Serina Blair",
    "text": "Such a nice place to go to! Very organized, prices are decent, and the owner is very friendly. I enjoy going and each time I find something good!",
    "createdAt": "2026-06-29T22:56:55.279081Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_28",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Alyssa Kruithoff",
    "text": "Has a amazing variety of stuff for really cheap prices! Definitely going to come again! 🙂",
    "createdAt": "2026-05-31T19:10:29.425025Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_29",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Carol Lee",
    "text": "I absolutely love this store!!  You never know what you maybe find. The owner is super friendly!! If you ,haven't been there you are missing out!!!",
    "createdAt": "2026-05-30T15:40:15.778101Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_30",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Haley Howard",
    "text": "My husband and I love this store! They have new stuff every week. I’m so glad Williamsburg has a store like this. We just recently bought this morning a coffee machine marked down to $70! The owner is friendly, kind, and helpful when you go in there especially with questions. Highly recommend for people who are looking for some good deals! :) We will be back!!",
    "createdAt": "2026-05-23T17:42:15.671187Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_31",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Jamie Bieron",
    "text": "This place is amazing.  They get leftovers from big box stores and genuinly do mark them down by 50% or more.",
    "createdAt": "2026-05-23T14:43:20.524379Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_32",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Justin Blair",
    "text": "I just heard of this place recently. I went today and this place is organized, has pretty good stuff, it was clean, and the lady there was very helpful and nice. The prices were good too. Great little spot. I will be back.",
    "createdAt": "2026-05-17T22:35:01.607158Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_33",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Patricia Byerly",
    "text": "This is a great place to find some real bargains!  Always something new..",
    "createdAt": "2026-05-02T22:55:45.018693Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_0",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Alishia Pretlow",
    "text": "I highly recommend this store to anyone looking for awesome deals and wonderful customer service!!! Visiting this shop has become a part of my weekly routine.",
    "createdAt": "2026-04-27T14:45:38.010429Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_1",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Jane Boggess",
    "text": "Love this place",
    "createdAt": "2026-04-04T15:05:57.610276Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_2",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Azn Flip",
    "text": "Help this store get bigger! I love her selection and she always has pricess reasonably low compared to retail! Nice and conversational. Worth the drive!",
    "createdAt": "2026-03-29T15:23:29.128646Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_3",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Samantha Vintimilla",
    "text": "This is my new favorite store",
    "createdAt": "2026-03-16T14:12:59.375259Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_4",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Michael Lindbom",
    "text": "Really cool! Saves lots of money!",
    "createdAt": "2026-03-06T16:34:28.963621Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_6",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "D Shet-Sali",
    "text": "This is a fun place to shop at. You never know what you're going to find or need. The owner is just so sweet. I went in to look around and came out with a bunch of stuff. It's not a real fancy store to shop at. Basic, plain and simple. And the store isn't too big to have a problem getting around with. There's lots of merchandise check up and down on the shelves and behind things. And dig through the bins. I'll be back.",
    "createdAt": "2026-02-15T03:42:20.997253Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_7",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Patti Ursel",
    "text": "We've been stopping in about once a week since it opened. Bargains are real, and the inventory changes with new additions every time. They take the extra time to check the products to be sure they work.",
    "createdAt": "2026-01-25T10:57:25.043239Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_24",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Aaron Pemberton",
    "text": "I had to come back and leave another review! I’m going to be honest. I won’t get anywhere else to shop but price point. If she don’t have what I want then I’ll wait. You can not I mean CAN NOT beat the prices she has. It’s so many different products it’s unreal. I tell Amanda all the time I need to get outta here before I spend all my money 🤣🤣🤣 go see her! You won’t regret it",
    "createdAt": "2026-01-24T16:13:58.110183Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_8",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Delores Garrett",
    "text": "I would definitely recommend visiting and seeing everything. Unbelievable amount of items to choose from.",
    "createdAt": "2025-12-29T10:31:26.949320Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  },
  {
    "id": "gg_seed_13",
    "source": "google",
    "stars": 5,
    "recommends": true,
    "author": "Lyndi Fedele",
    "text": "Great prices, very clean and inviting store atmosphere. Loved the hidden gems I found for a bargain price! The best part is there is regular stock replacement so each week there are new items to shop for! Finally a place that I can easily provide my household with new products at a great price!",
    "createdAt": "2025-12-07T17:37:30.349681Z",
    "url": "https://www.google.com/maps/place/Price+Point+Outlet/@37.3709472,-76.7793374,17z/data=!4m15!1m8!3m7!1s0x89b08da62c121819:0x68dbafc0c2f89caf!2s7521+Richmond+Rd,+Williamsburg,+VA+23188!3b1!8m2!3d37.3709472!4d-76.7767625!16s%2Fg%2F11b8v5qx40!3m5!1s0x89b08d84eb86d917:0x4d8ee186c0598f4f!8m2!3d37.371719!4d-76.776226!16s%2Fg%2F11yn3s0vfs!5m1!1e4?entry=ttu"
  }
];
/* END_GOOGLE_SEED */

/* BEGIN_FB_AUTHORS */
const FB_STORY_AUTHORS = {
  "38094023763574324": "D'Lynn Amatrone",
  "29343041675284349": "Ashley Wooten",
  "1803360360848116": "Rose Tate",
  "29264522439804723": "Stacy Masters",
  "10234228025307887": "Alicia Burney",
  "10247968549573590": "Kimberly Jones",
  "10166202282448487": "Lisa Sillery Tomasek",
  "28102017756084600": "Jerry Adams III",
  "28320697924192733": "Taylor Mylum Franklin",
  "10235505738407203": "Michelle Dorrion",
  "10175627811070494": "Tiffany Nichols",
  "4669811296587952": "Toni Wright",
  "10175587196685650": "Mary Marie",
  "10244937290951973": "Resa Reid",
  "10238757821381533": "Kim Simons",
  "10238584998635014": "Susie Warren",
  "10239541889138646": "Barbara Brand",
  "27906603309000820": "Joanne Tyndall",
  "10163899418689833": "Beth Hogge",
  "28426323386971836": "Sharon Mohrmann",
  "10168054486728696": "Angie Brooks",
  "28061349833460779": "Rana Chandler",
  "122162170016414436": "Michelle Hasbrouck",
  "38654532390804187": "Jeffrey Davis",
  "10237519259173208": "Katie Nuzzo",
  "10241083233845536": "Melissa Mintern Doak",
  "10242948042345386": "Mae Ling",
  "27577913685241396": "Maria Gunther",
  "29009618108626780": "Cherwanna Braxton",
  "28351844631074127": "Victor Gtwog",
  "38075183945405792": "Cmi Mcil",
  "10164859620017017": "Sandy Tyrone Esterman",
  "5483158251909425": "Mark Stuffel",
  "4345822802333198": "Tori Mathers",
  "10163248348540920": "Anne Swygart",
  "1746457326604669": "Rhonda Gayle",
  "10243476588428597": "Glenda Williams Phillips",
  "2299330967484058": "Carissa Williams",
  "4490289364589236": "Kathryn Shelton Fuchs",
  "10243363798452873": "Ellyn Clarno Stephens",
  "26889318950699385": "Andy Carpenter",
  "943592078129728": "Samantha Vintimilla",
  "27306877005569099": "Jackie Johnson",
  "122278674620237570": "Dawn Hutchens",
  "4169650470012907": "Taylor Lasko",
  "864105259859421": "QueenKim Buff",
  "871425892337669": "Jasmine Logan",
  "3279099775592704": "Aaron Pemberton",
  "10241667345720354": "Matt Mckeoun"
};
/* END_FB_AUTHORS */

function lookupSeedFbAuthor(storyId) {
  return (storyId && FB_STORY_AUTHORS[storyId]) || '';
}

const ALLOWED_ORIGINS = new Set([
  'https://pricepointoutlet.us',
  'https://www.pricepointoutlet.us',
  'https://price-point-outlet-site.pages.dev',
  'http://localhost:8788',
  'http://127.0.0.1:8788'
]);

function buildCorsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Vary': 'Origin'
  };
  if (ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function sanitizeErrorMessage(msg) {
  return String(msg || 'Upstream reviews request failed')
    .replace(/access_token=[^&\s"']+/gi, 'access_token=[REDACTED]')
    .replace(/key=[^&\s"']+/gi, 'key=[REDACTED]')
    .replace(/client_secret=[^&\s"']+/gi, 'client_secret=[REDACTED]')
    .replace(/refresh_token=[^&\s"']+/gi, 'refresh_token=[REDACTED]');
}

function cleanGoogleComment(raw) {
  let text = String(raw || '').trim();
  if (!text) return '';
  // Unwrap Google Takeout "(Translated by Google) ... (Original) ..." blocks cleanly
  const origIdx = text.indexOf('\n\n(Original)\n');
  if (text.startsWith('(Translated by Google)') && origIdx !== -1) {
    text = text.replace(/^\(Translated by Google\)\s*/i, '').slice(0, origIdx).trim();
  }
  return text;
}

function makeReviewFingerprint(item) {
  const authorKey = String(item.author || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
  const textKey = String(item.text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 56);
  return `${authorKey}|${textKey}`;
}

function mergeUniqueGoogleReviews(...lists) {
  const seenFingerprints = new Set();
  const seenAuthorTimes = [];
  const merged = [];

  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item.stars !== 'number' || item.stars < 4) continue;
      const text = cleanGoogleComment(item.text);
      if (!text) continue;

      const normalized = {
        ...item,
        source: 'google',
        recommends: true,
        text,
        url: item.url || GOOGLE_MAPS_PLACE_URL
      };

      const fp = makeReviewFingerprint(normalized);
      if (seenFingerprints.has(fp)) continue;

      const authorKey = String(normalized.author || '').toLowerCase().trim();
      const ts = normalized.createdAt ? new Date(normalized.createdAt).getTime() : 0;
      if (
        authorKey &&
        ts > 0 &&
        seenAuthorTimes.some((e) => e.authorKey === authorKey && Math.abs(e.ts - ts) < 172800000)
      ) {
        continue;
      }

      seenFingerprints.add(fp);
      if (authorKey && ts > 0) seenAuthorTimes.push({ authorKey, ts });
      merged.push(normalized);
    }
  }

  return merged;
}

export async function onRequestOptions(context) {
  return new Response(null, {
    status: 204,
    headers: buildCorsHeaders(context.request)
  });
}

async function fetchFacebookReviews(pageId, token) {
  if (!token) {
    return { configured: false, ok: false, overallRating: null, totalCount: 0, items: [], error: null };
  }

  try {
    const infoUrl = `https://graph.facebook.com/v24.0/${encodeURIComponent(pageId)}?fields=overall_star_rating,rating_count&access_token=${encodeURIComponent(token)}`;
    const firstPageUrl = `https://graph.facebook.com/v24.0/${encodeURIComponent(pageId)}/ratings?fields=${encodeURIComponent('created_time,has_rating,has_review,rating,recommendation_type,reviewer,review_text,open_graph_story{id}')}&limit=100&access_token=${encodeURIComponent(token)}`;

    const [infoRes, firstRatingsRes] = await Promise.all([
      fetch(infoUrl, { headers: { Accept: 'application/json' } }),
      fetch(firstPageUrl, { headers: { Accept: 'application/json' } })
    ]);

    const infoJson = await infoRes.json().catch(() => ({}));
    let ratingsJson = await firstRatingsRes.json().catch(() => ({}));

    if (!firstRatingsRes.ok || ratingsJson.error) {
      return {
        configured: true,
        ok: false,
        overallRating: null,
        totalCount: 0,
        items: [],
        error: sanitizeErrorMessage(ratingsJson.error?.message || `Meta HTTP ${firstRatingsRes.status}`)
      };
    }

    const rawList = Array.isArray(ratingsJson.data) ? [...ratingsJson.data] : [];
    let nextUrl = ratingsJson.paging?.next || null;
    let pageGuard = 1;

    // Auto-paginate up to 400 Facebook reviews as the store grows
    while (nextUrl && pageGuard < 4) {
      pageGuard++;
      const nextRes = await fetch(nextUrl, { headers: { Accept: 'application/json' } });
      if (!nextRes.ok) break;
      const nextJson = await nextRes.json().catch(() => ({}));
      if (Array.isArray(nextJson.data) && nextJson.data.length) {
        rawList.push(...nextJson.data);
        nextUrl = nextJson.paging?.next || null;
      } else {
        break;
      }
    }

    const items = [];
    for (let i = 0; i < rawList.length; i++) {
      const entry = rawList[i];
      if (!entry) continue;

      const text = String(entry.review_text || '').trim();
      if (!text) continue;

      // Strict 4 & 5 Star / Positive Recommendation filter
      const numericRating = typeof entry.rating === 'number' ? entry.rating : null;
      const isFourOrFiveStar = numericRating !== null && numericRating >= 4;
      const isPositiveRec = numericRating === null && entry.recommendation_type === 'positive';
      if (!isFourOrFiveStar && !isPositiveRec) continue;

      const storyId = entry.open_graph_story?.id ? String(entry.open_graph_story.id) : '';
      items.push({
        id: `fb_${storyId || i}`,
        source: 'facebook',
        stars: numericRating !== null ? numericRating : 5,
        recommends: entry.recommendation_type === 'positive',
        author: (entry.reviewer?.name && String(entry.reviewer.name).trim()) || lookupSeedFbAuthor(storyId),
        text,
        createdAt: entry.created_time || null,
        url: storyId ? `https://www.facebook.com/${encodeURIComponent(storyId)}` : FB_PUBLIC_REVIEWS_URL
      });
    }

    const overallRating =
      typeof infoJson.overall_star_rating === 'number' ? infoJson.overall_star_rating : 5.0;
    const totalCount =
      typeof infoJson.rating_count === 'number' && infoJson.rating_count >= items.length
        ? infoJson.rating_count
        : items.length;

    return {
      configured: true,
      ok: true,
      overallRating,
      totalCount,
      items,
      error: null
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      overallRating: null,
      totalCount: 0,
      items: [],
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

function mapGbpStarEnum(starEnum) {
  if (typeof starEnum === 'number') return starEnum;
  const map = { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 };
  return map[String(starEnum || '').toUpperCase()] || 0;
}

async function fetchGoogleBusinessProfileReviews(env) {
  const clientId = env.GBP_CLIENT_ID && String(env.GBP_CLIENT_ID).trim();
  const clientSecret = env.GBP_CLIENT_SECRET && String(env.GBP_CLIENT_SECRET).trim();
  const refreshToken = env.GBP_REFRESH_TOKEN && String(env.GBP_REFRESH_TOKEN).trim();
  const locationName = env.GBP_LOCATION_NAME && String(env.GBP_LOCATION_NAME).trim();

  if (!clientId || !clientSecret || !refreshToken || !locationName) return null;

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token'
      })
    });
    const tokenJson = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenJson.access_token) {
      return {
        configured: true,
        ok: false,
        mode: 'gbp_oauth',
        overallRating: null,
        totalCount: 0,
        items: [],
        error: sanitizeErrorMessage(tokenJson.error_description || tokenJson.error || `GBP OAuth HTTP ${tokenRes.status}`)
      };
    }

    const rawReviews = [];
    let overallRating = null;
    let totalCount = 0;
    let pageToken = '';
    let pages = 0;

    while (pages < 8) {
      pages++;
      const url = new URL(`https://mybusiness.googleapis.com/v4/${locationName.replace(/^\/+/, '')}/reviews`);
      url.searchParams.set('pageSize', '50');
      url.searchParams.set('orderBy', 'updateTime desc');
      if (pageToken) url.searchParams.set('pageToken', pageToken);

      const res = await fetch(url.toString(), {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${tokenJson.access_token}`
        }
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.error) {
        if (pages === 1) {
          return {
            configured: true,
            ok: false,
            mode: 'gbp_oauth',
            overallRating: null,
            totalCount: 0,
            items: [],
            error: sanitizeErrorMessage(json.error?.message || `GBP API HTTP ${res.status}`)
          };
        }
        break;
      }

      if (typeof json.averageRating === 'number') overallRating = json.averageRating;
      if (typeof json.totalReviewCount === 'number') totalCount = json.totalReviewCount;
      if (Array.isArray(json.reviews)) rawReviews.push(...json.reviews);

      if (json.nextPageToken) {
        pageToken = json.nextPageToken;
      } else {
        break;
      }
    }

    const liveItems = [];
    for (let i = 0; i < rawReviews.length; i++) {
      const rev = rawReviews[i];
      if (!rev) continue;
      const stars = mapGbpStarEnum(rev.starRating);
      if (stars < 4) continue;
      const text = cleanGoogleComment(rev.comment);
      if (!text) continue;
      const replyText = cleanGoogleComment(rev.reviewReply?.comment);

      liveItems.push({
        id: `gg_gbp_${rev.reviewId || i}`,
        source: 'google',
        stars,
        recommends: true,
        author: rev.reviewer?.displayName ? String(rev.reviewer.displayName).trim() : '',
        text,
        ownerReply: replyText || null,
        ownerReplyAt: replyText ? rev.reviewReply?.updateTime || null : null,
        createdAt: rev.createTime || rev.updateTime || null,
        url: GOOGLE_MAPS_PLACE_URL
      });
    }

    const merged = mergeUniqueGoogleReviews(liveItems, GOOGLE_SEED_REVIEWS);
    return {
      configured: true,
      ok: true,
      mode: 'gbp_full_auto',
      overallRating,
      totalCount: Math.max(totalCount, merged.length),
      items: merged,
      error: null
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      mode: 'gbp_oauth',
      overallRating: null,
      totalCount: 0,
      items: [],
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

async function fetchGoogleReviews(context, apiKey, configuredPlaceId) {
  const { env } = context;

  // 1. Prefer full-history Google Business Profile API when OAuth secrets are configured
  const gbpResult = await fetchGoogleBusinessProfileReviews(env);
  if (gbpResult && gbpResult.ok) {
    if (env.REVIEWS_KV && typeof env.REVIEWS_KV.put === 'function' && gbpResult.items.length) {
      context.waitUntil(env.REVIEWS_KV.put('google_reviews_v1', JSON.stringify(gbpResult.items)).catch(() => {}));
    }
    return gbpResult;
  }
  const gbpDiagError = gbpResult && !gbpResult.ok ? gbpResult.error : null;

  // 2. Read any auto-accumulated Google reviews from Cloudflare KV if bound
  let kvItems = [];
  if (env.REVIEWS_KV && typeof env.REVIEWS_KV.get === 'function') {
    try {
      const stored = await env.REVIEWS_KV.get('google_reviews_v1', 'json');
      if (Array.isArray(stored)) kvItems = stored;
    } catch (_) {}
  }

  if (!apiKey) {
    if (GOOGLE_SEED_REVIEWS.length || kvItems.length) {
      const fallbackMerged = mergeUniqueGoogleReviews(kvItems, GOOGLE_SEED_REVIEWS);
      return {
        configured: true,
        ok: true,
        mode: 'seed_only',
        overallRating: 4.9,
        totalCount: fallbackMerged.length,
        items: fallbackMerged,
        error: null
      };
    }
    return { configured: false, ok: false, mode: 'none', overallRating: null, totalCount: 0, items: [], error: null };
  }

  try {
    let placeId = configuredPlaceId;

    if (!placeId) {
      const searchRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.displayName'
        },
        body: JSON.stringify({
          textQuery: 'Price Point Outlet 7521 Richmond Rd Williamsburg VA 23188',
          maxResultCount: 5
        })
      });
      const searchJson = await searchRes.json().catch(() => ({}));
      const places = Array.isArray(searchJson.places) ? searchJson.places : [];
      const matched = places.find((p) => /price\s*point/i.test(p.displayName?.text || '')) || places[0];
      placeId = matched?.id || '';
    }

    if (!placeId) {
      const seedMerged = mergeUniqueGoogleReviews(kvItems, GOOGLE_SEED_REVIEWS);
      return {
        configured: true,
        ok: seedMerged.length > 0,
        mode: 'seed_fallback',
        overallRating: seedMerged.length ? 4.9 : null,
        totalCount: seedMerged.length,
        items: seedMerged,
        error: 'Google Place ID could not be resolved.'
      };
    }

    const detailsRes = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
      {
        headers: {
          Accept: 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'id,rating,userRatingCount,googleMapsUri,reviews'
        }
      }
    );

    const detailsJson = await detailsRes.json().catch(() => ({}));
    if (!detailsRes.ok || detailsJson.error) {
      const seedMerged = mergeUniqueGoogleReviews(kvItems, GOOGLE_SEED_REVIEWS);
      return {
        configured: true,
        ok: seedMerged.length > 0,
        mode: 'seed_fallback',
        overallRating: seedMerged.length ? 4.9 : null,
        totalCount: seedMerged.length,
        items: seedMerged,
        error: sanitizeErrorMessage(detailsJson.error?.message || `Google Places HTTP ${detailsRes.status}`)
      };
    }

    const rawReviews = Array.isArray(detailsJson.reviews) ? detailsJson.reviews : [];
    const mapsUri = detailsJson.googleMapsUri || GOOGLE_MAPS_PLACE_URL;
    const liveItems = [];

    for (let i = 0; i < rawReviews.length; i++) {
      const rev = rawReviews[i];
      if (!rev) continue;
      const stars = typeof rev.rating === 'number' ? rev.rating : 0;
      if (stars < 4) continue;

      const text = cleanGoogleComment(rev.text?.text || rev.originalText?.text || '');
      if (!text) continue;

      liveItems.push({
        id: `gg_${i}_${rev.publishTime || ''}`,
        source: 'google',
        stars,
        recommends: true,
        author: rev.authorAttribution?.displayName ? String(rev.authorAttribution.displayName).trim() : '',
        text,
        createdAt: rev.publishTime || null,
        url: rev.googleMapsUri || rev.authorAttribution?.uri || mapsUri
      });
    }

    // Persist newly discovered live Google Places reviews into KV when bound
    if (env.REVIEWS_KV && typeof env.REVIEWS_KV.put === 'function' && liveItems.length) {
      const nextKv = mergeUniqueGoogleReviews(liveItems, kvItems);
      if (nextKv.length > kvItems.length) {
        context.waitUntil(env.REVIEWS_KV.put('google_reviews_v1', JSON.stringify(nextKv)).catch(() => {}));
      }
    }

    const merged = mergeUniqueGoogleReviews(liveItems, kvItems, GOOGLE_SEED_REVIEWS);
    const totalCount =
      typeof detailsJson.userRatingCount === 'number' && detailsJson.userRatingCount >= merged.length
        ? detailsJson.userRatingCount
        : merged.length;

    return {
      configured: true,
      ok: true,
      mode: GOOGLE_SEED_REVIEWS.length ? 'places_plus_seed' : 'places_live',
      overallRating: typeof detailsJson.rating === 'number' ? detailsJson.rating : null,
      totalCount,
      items: merged,
      error: gbpDiagError
    };
  } catch (err) {
    const seedMerged = mergeUniqueGoogleReviews(kvItems, GOOGLE_SEED_REVIEWS);
    return {
      configured: true,
      ok: seedMerged.length > 0,
      mode: 'seed_fallback',
      overallRating: seedMerged.length ? 4.9 : null,
      totalCount: seedMerged.length,
      items: seedMerged,
      error: sanitizeErrorMessage(err?.message)
    };
  }
}

export async function onRequestGet(context) {
  const { env, request } = context;
  const pageId = (env.FB_PAGE_ID && String(env.FB_PAGE_ID).trim()) || DEFAULT_PAGE_ID;
  const fbToken = env.FB_PAGE_TOKEN && String(env.FB_PAGE_TOKEN).trim();
  const googleKey = env.GOOGLE_PLACES_API_KEY && String(env.GOOGLE_PLACES_API_KEY).trim();
  const googlePlaceId = env.GOOGLE_PLACE_ID && String(env.GOOGLE_PLACE_ID).trim();
  const hasGbp = Boolean(env.GBP_REFRESH_TOKEN);
  const baseHeaders = buildCorsHeaders(request);

  if (!fbToken && !googleKey && !hasGbp && !GOOGLE_SEED_REVIEWS.length) {
    return new Response(
      JSON.stringify({
        configured: false,
        ok: false,
        minStars: 4,
        sources: {
          facebook: { configured: false, ok: false, count: 0 },
          google: { configured: false, ok: false, count: 0 }
        },
        data: []
      }),
      {
        status: 200,
        headers: {
          ...baseHeaders,
          'Cache-Control': 'no-store'
        }
      }
    );
  }

  const reqUrl = new URL(request.url);
  const gModeKey = hasGbp ? 'gbp' : googleKey ? 'places' : '0';
  const canonicalCacheUrl = `${reqUrl.origin}/api/reviews?v=7&page=${encodeURIComponent(pageId)}&g=${gModeKey}&s=${GOOGLE_SEED_REVIEWS.length}&f=${Object.keys(FB_STORY_AUTHORS).length}`;
  const cache = caches.default;
  const cacheKey = new Request(canonicalCacheUrl, { method: 'GET' });

  const cached = await cache.match(cacheKey);
  if (cached) {
    const hitHeaders = new Headers(cached.headers);
    Object.entries(baseHeaders).forEach(([k, v]) => hitHeaders.set(k, v));
    hitHeaders.set('X-Reviews-Cache', 'HIT');
    return new Response(cached.body, {
      status: cached.status,
      headers: hitHeaders
    });
  }

  const [fbResult, googleResult] = await Promise.all([
    fetchFacebookReviews(pageId, fbToken),
    fetchGoogleReviews(context, googleKey, googlePlaceId)
  ]);

  const combined = [...googleResult.items, ...fbResult.items].sort((a, b) => {
    const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return tb - ta;
  });

  const anyOk = fbResult.ok || googleResult.ok;
  const fbTotal = fbResult.totalCount || 0;
  const ggTotal = googleResult.totalCount || 0;
  const combinedTotalRatings = fbTotal + ggTotal;
  let combinedOverallRating = null;
  if (
    typeof fbResult.overallRating === 'number' &&
    typeof googleResult.overallRating === 'number' &&
    combinedTotalRatings > 0
  ) {
    combinedOverallRating = Number(
      ((fbResult.overallRating * fbTotal + googleResult.overallRating * ggTotal) / combinedTotalRatings).toFixed(2)
    );
  } else if (typeof googleResult.overallRating === 'number') {
    combinedOverallRating = Number(googleResult.overallRating.toFixed(2));
  } else if (typeof fbResult.overallRating === 'number') {
    combinedOverallRating = Number(fbResult.overallRating.toFixed(2));
  }

  const payloadBody = JSON.stringify({
    configured: true,
    ok: anyOk,
    minStars: 4,
    syncedAt: new Date().toISOString(),
    count: combined.length,
    combinedStats: {
      overallRating: combinedOverallRating,
      totalRatings: combinedTotalRatings,
      writtenFourFiveCount: combined.length
    },
    sources: {
      facebook: {
        configured: fbResult.configured,
        ok: fbResult.ok,
        overallRating: fbResult.overallRating,
        totalCount: fbResult.totalCount,
        count: fbResult.items.length,
        error: fbResult.error
      },
      google: {
        configured: googleResult.configured,
        ok: googleResult.ok,
        mode: googleResult.mode,
        overallRating: googleResult.overallRating,
        totalCount: googleResult.totalCount,
        count: googleResult.items.length,
        error: googleResult.error
      }
    },
    data: combined
  });

  if (!anyOk) {
    return new Response(payloadBody, {
      status: 200,
      headers: {
        ...baseHeaders,
        'Cache-Control': 'no-store'
      }
    });
  }

  const cacheableResponse = new Response(payloadBody, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600'
    }
  });

  context.waitUntil(cache.put(cacheKey, cacheableResponse.clone()));

  return new Response(payloadBody, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Cache-Control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=600',
      'X-Reviews-Cache': 'MISS'
    }
  });
}
