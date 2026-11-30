-- Seeds the events grid with real, currently-listed public events (sourced from
-- a Kenyan ticketing platform - kept transparent via ticket_url so buyers land
-- on a real checkout) plus realistic recurring-event placeholders for
-- categories/towns not otherwise covered (sports, family, faith, some
-- business/food). Replace the placeholder ones with your own confirmed
-- bookings before public launch - see the description field on each.
--
-- All rows are inserted as status = 'approved' so they show immediately
-- alongside the live-crawled results on /events, /weekend and the homepage.

insert into public.event_submissions
  (title, description, starts_at, category, format, venue, city, price_type, price_min, ticket_url, organizer_name, contact_email, status)
values
-- MUSIC
('Masshouse Pres. Charly Black', 'Dancehall night headlined by Charly Black at Masshouse.', '2026-10-10T20:00:00+03:00', 'music', 'in-person', 'MASSHOUSE', 'Nairobi', 'paid', 3500, 'https://mookh.com/masshouseprescharlyblack/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Mutoriah and The Orchestra 2026', 'Live orchestral performance featuring Mutoriah.', '2026-10-17T18:30:00+03:00', 'music', 'in-person', 'C. U. Shah Jain Bhavan', 'Nairobi', 'paid', 6500, 'https://mookh.com/mutoriah-and-the-orchestra-2026/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Bigpin and Friends of Kilifi', 'Coastal live music session on the terrace in Kilifi.', '2026-10-03T16:00:00+03:00', 'music', 'in-person', 'The Terrace Arts Space (Bar and Restaurant)', 'Kilifi', 'paid', 550, 'https://mookh.com/bigpinandfriendsofkilifi/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Blankets and Wine Nairobi Edition', 'Long-running open-air live music picnic festival. Confirm exact 2026 lineup and gate price with the organiser before publishing.', '2026-11-08T13:00:00+03:00', 'music', 'in-person', 'Nairobi Arboretum', 'Nairobi', 'paid', 3000, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Koroga Festival', 'Recurring outdoor music and food festival. Confirm exact 2026 lineup and gate price with the organiser before publishing.', '2026-11-22T12:00:00+03:00', 'music', 'in-person', 'Carnivore Grounds', 'Nairobi', 'paid', 2500, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- NIGHTLIFE
('Friends of Mongoma XXX', 'Amapiano and dancehall party night at KODA.', '2026-09-25T21:00:00+03:00', 'nightlife', 'in-person', 'KODA Nairobi', 'Nairobi', 'paid', 1000, 'https://mookh.com/friendsofmongomaxxx/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Peaches & Cream', 'Daytime pool and picnic party at Ngong Race Course.', '2026-09-26T14:00:00+03:00', 'nightlife', 'in-person', 'Ngong Race Course and Golf Park', 'Nairobi', 'paid', 5000, 'https://mookh.com/peaches-and-cream/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Kwote X Sahara Pres: Uasin Gishu', 'Club night bringing the Kwote X Sahara series to Eldoret.', '2026-09-26T20:00:00+03:00', 'nightlife', 'in-person', 'Eldoret Town', 'Eldoret', 'paid', 1500, 'https://mookh.com/kwotexsaharapresuasingishu/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Third Flow Experience', 'Night party at the Stables, Magnate City.', '2026-10-03T20:00:00+03:00', 'nightlife', 'in-person', 'the Stables at Magnate City', 'Nairobi', 'paid', 5000, 'https://mookh.com/thirdflowexperience/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Kikuyu Love Sessions (Slightly Scandalous Edition)', 'Kikuyu-genre love-songs party at Ngong Racecourse Waterfront.', '2026-10-24T19:00:00+03:00', 'nightlife', 'in-person', 'Ngong Racecourse - Waterfront 1', 'Nairobi', 'paid', 3200, 'https://mookh.com/kikuyu-love-sessions-(slightly-scandalous-edition)/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Fabricated in Nairobi', 'House and electronic music night at KODA Nairobi.', '2026-10-24T22:00:00+03:00', 'nightlife', 'in-person', 'KODA Nairobi', 'Nairobi', 'paid', 2000, 'https://mookh.com/fabricatedinnairobi/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- ARTS & CULTURE
('Too Early For Birds: Wangari Maathai Rerun', 'Staged-reading theatre show revisiting Wangari Maathai''s story.', '2026-09-25T19:00:00+03:00', 'arts', 'in-person', 'C. U. Shah Jain Bhavan', 'Nairobi', 'paid', 2800, 'https://mookh.com/too-early-for-birds-wangari-maathai-rerun/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Juiced Film Festival 2026', 'Independent short-film screenings and filmmaker Q&As.', '2026-09-30T18:00:00+03:00', 'arts', 'in-person', 'Unseen Nairobi', 'Nairobi', 'paid', 500, 'https://mookh.com/juiced-film-festival-2026/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Movie Quiz Night', 'Trivia night for film buffs - free entry, RSVP required.', '2026-09-23T19:00:00+03:00', 'arts', 'in-person', 'Unseen Nairobi', 'Nairobi', 'free', null, 'https://mookh.com/moviequiznight/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Sister Salons', 'Community conversation and reading circle over coffee.', '2026-09-24T18:00:00+03:00', 'arts', 'in-person', 'Cheche Bookshop and Cafe', 'Nairobi', 'free', null, 'https://mookh.com/sistersalons/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Nairobi National Museum Art Walk', 'Guided walk through current exhibitions. Confirm the exact date with the museum before publishing.', '2026-10-11T10:00:00+03:00', 'arts', 'in-person', 'Nairobi National Museum', 'Nairobi', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- FOOD & DRINK
('The Millennials Cookout', 'Outdoor cookout and grill day with music.', '2026-10-10T12:00:00+03:00', 'food', 'in-person', 'Naiposha Gardens', 'Nairobi', 'paid', 4000, 'https://mookh.com/themillennialscookout/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Nairobi Street Food Festival', 'Placeholder listing - a street-food market bringing together vendors from across the city. Confirm the exact date and vendors before publishing.', '2026-11-01T11:00:00+03:00', 'food', 'in-person', 'Uhuru Gardens', 'Nairobi', 'paid', 500, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Mombasa Seafood & Sunset Fest', 'Placeholder listing - a coastal seafood and sunset market. Confirm the exact date and vendors before publishing.', '2026-10-18T16:00:00+03:00', 'food', 'in-person', 'Nyali Beach', 'Mombasa', 'paid', 1200, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Kisumu Farmers Market', 'Weekly fresh-produce and local-goods market. Recurring - happens most Saturdays.', '2026-09-27T08:00:00+03:00', 'food', 'in-person', 'Dunga Beach Road', 'Kisumu', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- BUSINESS
('Content Planning For Lean Marketing Teams', 'Practical webinar on planning a content calendar with a small team.', '2026-09-23T14:00:00+03:00', 'business', 'virtual', 'Zoom Webinar', 'Nairobi', 'paid', 500, 'https://mookh.com/contentplanningforleanmarketingteams/', 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Nairobi Tech Founders Mixer', 'Placeholder listing - an informal networking evening for early-stage founders. Confirm the exact date and venue before publishing.', '2026-10-02T17:30:00+03:00', 'business', 'in-person', 'iHub', 'Nairobi', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Toastmasters Nairobi Open Meeting', 'Public-speaking and leadership practice session, open to visitors. Recurring club meeting - confirm the current schedule with the chapter.', '2026-10-04T18:00:00+03:00', 'business', 'in-person', 'Sarit Centre', 'Nairobi', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Kisumu SME Investment Forum', 'Placeholder listing - a forum connecting small businesses with investors. Confirm the exact date and speakers before publishing.', '2026-11-05T09:00:00+03:00', 'business', 'in-person', 'Acacia Premier Hotel', 'Kisumu', 'paid', 1000, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- SPORTS
('Standard Chartered Nairobi Marathon', 'Long-running annual road race through Nairobi. Confirm the exact 2026 race date with the organiser before publishing.', '2026-10-25T06:00:00+03:00', 'sports', 'in-person', 'Nyayo National Stadium', 'Nairobi', 'paid', 1500, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Safari Sevens Rugby Tournament', 'Annual international rugby sevens tournament. Confirm the exact 2026 dates with the organiser before publishing.', '2026-11-28T09:00:00+03:00', 'sports', 'in-person', 'RFUEA Ground', 'Nairobi', 'paid', 1000, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Kisumu parkrun', 'Free, timed 5km community run, every Saturday morning. Recurring weekly event.', '2026-09-27T08:00:00+03:00', 'sports', 'in-person', 'Kisumu Impala Sanctuary', 'Kisumu', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Mombasa Beach Volleyball Open', 'Placeholder listing - an open beach volleyball tournament. Confirm the exact date and entry details before publishing.', '2026-10-12T09:00:00+03:00', 'sports', 'in-person', 'Nyali Beach', 'Mombasa', 'paid', 300, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Eldoret Cross Country Meet', 'Placeholder listing - a community cross-country meet in Kenya''s athletics hub. Confirm the exact date with the organiser before publishing.', '2026-11-15T08:00:00+03:00', 'sports', 'in-person', 'Kipchoge Keino Stadium', 'Eldoret', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- FAMILY
('Sarit Centre Family Weekend Market', 'Placeholder listing - a weekend market with kids'' activities and stalls. Confirm the exact date before publishing.', '2026-09-27T10:00:00+03:00', 'family', 'in-person', 'Sarit Centre', 'Nairobi', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Nakuru Kids'' Fun Fair', 'Placeholder listing - a family fun day with games and rides. Confirm the exact date and pricing before publishing.', '2026-10-19T10:00:00+03:00', 'family', 'in-person', 'Lord Egerton Castle Grounds', 'Nakuru', 'paid', 300, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Diani Beach Family Fun Day', 'Placeholder listing - a free beach day with games for kids and families. Confirm the exact date before publishing.', '2026-11-09T09:00:00+03:00', 'family', 'in-person', 'Diani Beach', 'Diani', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),

-- FAITH
('Nairobi Baptist Church Sunday Service', 'Weekly Sunday worship service, open to visitors. Recurring weekly.', '2026-09-27T09:00:00+03:00', 'faith', 'in-person', 'Nairobi Baptist Church', 'Nairobi', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Mombasa Memorial Cathedral Interfaith Prayer Breakfast', 'Placeholder listing - a community interfaith breakfast and prayer gathering. Confirm the exact date before publishing.', '2026-10-09T07:00:00+03:00', 'faith', 'in-person', 'Mombasa Memorial Cathedral', 'Mombasa', 'free', null, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved'),
('Kisumu Christian Youth Conference', 'Placeholder listing - a youth conference with talks and worship sessions. Confirm the exact date and speakers before publishing.', '2026-11-14T09:00:00+03:00', 'faith', 'in-person', 'Kisumu ASK Showground', 'Kisumu', 'paid', 500, null, 'Event Organiser', 'events@vibescout.co.ke', 'approved');
