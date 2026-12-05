import type { McpGuide } from '@aphexcms/cms-core/server';
import { copyGuide } from './copy-guide';
import { planGuide } from './plan-guide';
import { cssReferenceText } from '../site/css-reference';

/**
 * The guides an owner's Claude or ChatGPT reads with get_guide when it's on that job
 * (core's `mcp.guides`). The connect instructions (./instructions.ts) list them and say
 * which to read when; this is the depth, so it costs nothing until it's asked for.
 *
 * They name only blocks, layouts and fields that exist (src/lib/schemaTypes). Change
 * a block and check the guide still describes it.
 */

const pages = `How a good small-business page is put together here, and which block does what.

## A page is a short argument

Every page answers, in order: what is this, is it for me, can I trust it, what does it cost, how do I get it. Pick the blocks that answer those for this business and stop. Five to eight blocks make a good homepage; three to five a good inner page. A visitor on a phone scrolls, but not forever.

There is no standard order: the "plan" guide gives this site its shapes to choose from. Whatever the shape, the first screen says what and for whom, proof comes early, and the page ends on an action. Leave out any block there's no true material for: most good pages have no stats, no logos, or no testimonials.

Inner pages (/about, /services, /menu, /contact) open with a smaller hero (centered with no photo, or split) and go straight to their subject.

## The blocks

Every block has eyebrow, heading and intro; most have links. "tone" is the section's background: leave it "auto", which follows the style's rhythm, unless the owner asks for one. "anchor" lets a menu link jump to the block (#menu). "spacing" (top and bottom: none, small or large; width) changes the room above and below one section and how wide it runs, over the page's own: leave it "auto" unless a section needs pulling closer to the one before or opening out. "hideOnPhones" hides a section on phones, for one that only works on a wide screen or repeats another there; check the phone picture after.

- hero: the first block of every page. Layouts: centered (a wide photo under the words if it has one; without, words only and larger), split (text beside a photo), fullBleed, overlay (words on the photo; \`wordStyle\` "big" sets them huge and lowercase across it, one word on a block of colour: a diner, a bar; with \`photos\`, small labelled photo chips drift along its foot), stream (moving photos: \`movingStyle\` "columns", words beside three columns of \`photos\` drifting up and down: a portfolio, a studio, a shop with many products; or "cards", centred words over a drifting ribbon of staggered photo cards, each \`photos\` item with a label and a small line), poster (one huge line, no photo), wordmark (the business name exactly as wide as the page, a photo under it: agencies), columns (a document's top row, heading left and words right: design studios, photographers). One or two buttons: more and none stands out. Use a photo layout only with a real photo; with none, centered or poster.
- features: what they offer, as cards. Layouts: grid (\`itemStyle\` cards puts each item in a card), tiles (photo tiles, good for services or rooms), overlay (words at the foot of each photo; \`wordsAt\` top puts the title and words at the top of each tall photo), reveal (tall photos over a band of the brand's colour with the title; the description opens on hover: three services or reasons with strong photos; \`hoverStyle\` widen makes it a full-width row of photo panels, the title running up each, the one under the pointer widening to show its words: four or five services), strip (tall photo cards drifting across the page, the title on top: five or more services or ranges), alternating (photo rows, for three or four things worth explaining), tabs, list (\`listStyle\` big makes it a big numbered index, each item's photo following the pointer). Three, four or six items read best. Each item gets an icon (a symbol, see Icons below, or the owner's own icon image uploaded with upload_asset into iconImage) or a photo, never both styles mixed in one block. iconPlace: corner puts icons top right of the card. iconStyle: plain draws icons without the coloured tile behind them, for a quieter card.
- mediaText: a photo beside a heading and a few lines. Layouts: column (the photo in a column), or bleed (the section edge to edge, the photo filling its half and the words on a tone; good on inverse or accent for a team or a place). \`side\` is left or right; alternate the side when two follow each other. The block for "our story".
- richText: prose, like a document: an about page's story, policies, terms. narrow for reading, wide rarely.
- steps: how it works, three or four steps. columns or timeline. Good for trades, bookings and anything with a process.
- gallery: photos. grid, masonry, mosaic, rows (every photo whole in its own shape: photographers), slideshow (one at a time with a 01 / 12 counter: a photographer's front page), collage (photos in set frames overlapping at the corners, like prints on a table: architects' models, a studio's process, a maker's workshop; five or six photos read best), or beforeAfter (each image with its "after" pair, for trades, cleaners, salons). Every image's caption is its description for people who can't see it: say what the photo shows.
- embed: a link from YouTube, Vimeo, Loom, TikTok or Instagram (one post), Google Maps, a form (Typeform, Tally, Google Forms: aspect tall), Calendly, Cal.com, Spotify or SoundCloud. Not a profile feed, reviews widget or shop button: those run scripts and can't be embedded. For a service not on the list, tell the owner to ask for it with Report a bug in the admin's sidebar. For online booking, use booking links (below) instead.
- testimonials: cards, wall, spotlight for one great quote, or rows (two rows drifting opposite ways across the page: for six or more). A detail ("Regular since 2019", a suburb) makes a quote believable, and a metric ("3x more jobs") makes it sell. Only real quotes the owner gave you: never write one.
- stats: a few big numbers (years open, jobs done, a rating). row, cards, giant, or panel (a panel over a photo, \`image\`: the heading on one side, the figures as rows with icons on the other). Three or four, all true.
- logos: who they work with or where they’ve been featured. strip, grid or moving (\`rowCount\` one: one row sliding across the page; two: two rows drifting opposite ways, for ten or more). A name without a logo shows as text.
- team: the people. grid, or list with bios. A photo each, or none for anyone.
- pricing: plans side by side (variant cards), or single (one plan with a pitch: the heading, intro and price in one card with optional \`tags\` drifting under them, the plan's inclusions ticked on an accent card beside it: memberships, retainers, one package), for services sold as packages or software. A yearly price and the switch only when there really is one. Make at most one plan stand out (highlighted). With three or more plans, give each after the first a featuresIntro ("Everything in Starter, plus:") and list only what it adds, so a bigger plan never looks like less.
- priceList: services or items with prices, in sections (Cuts, Colour; Callouts, Hourly). columns, list, table (name, time and price in columns: salons, spas, clinics), split (each section's name large at the side: a long list in calm styles), centred (one service at a time, centred: boutique salons and spas), or cards with photos. Put how long a service takes in \`duration\`. For a salon, a trade's rates, a small shop.
- faq: Layouts: beside (the questions beside the heading), below (under it) or twoColumns (two ruled columns under the heading: for ten or more). \`answers\` is open (each opens on a click, the default) or shown (every answer showing). Five to eight real questions, answered in a few lines each.
- contact: address, hours, phone and email, read from siteSettings, with a link to directions and optionally a form. Never retype those details into another block.
- locations: shops or branches as cards or rows, each with its own address, hours, a note and links (order on Grab, book); "Get directions" is added for each. A place still to open is status "soon". For more than one place; one place is the contact block's job.
- divider: a strip between two sections: ribbon or ticker (two to six short words in a band: "Wood-fired", "Open late"), ornament (a hairline and one glyph), or a pattern (checks, scallop, stripes). Decoration with one job, to change the pace; one or two a page at most, never two in a row.
- formBlock: a form on its own: enquiries, bookings, quotes, sign-ups. A form is its own document; reference it.
- A form's questions (its \`fields\`): formText (short answer), formEmail, formPhone, formTextarea (long answer), formDate (\`notPast\` for bookings), formRadio (choose one, up to about five choices) or formSelect (a dropdown, for more), each with \`options\`, formCheckbox, formNumber, and formMessage for words between questions. Give each a \`label\` the visitor reads; leave \`name\` empty and the save makes one from the label.
- cta: a bold band asking for one action: book, call, get a quote. banner, card, or split with a photo. Usually the last block.
- postsBlock: Latest posts, the blog's newest on a page ("Latest news" on the homepage). cards, featured (one big, the rest beside it) or list. source: latest, category (with a postCategory reference) or picked (post references). It shows nothing until a post is published, so it's safe to add before there are any. Read the "blog" guide.
- composition: Custom section. Read the "custom-sections" guide before using one.
- Overlap between sections: hero (centered, split, wordmark, with a photo), mediaText and gallery have \`hang\`: s, m or l. The photo reaches past the bottom of its section into the top of the next one, and the next section's words move down to clear it. It's the look of an architect's or a studio's site. Use it once or twice a page, on a strong photo, never on two sections in a row; it works best when the next section has a different background. Phones ignore it. A custom section's column has the same \`hang\`, for a photo in its bottom row.
- Every block also has a "style" object for its background: a gradient (fill linear or radial, fillTo a brand colour), a pattern (texture), a photo. One glowing section, with grain if it suits, gives a page character without a custom section. The "custom-sections" guide lists every value.

## Icons

Items in features, steps and stats, and a formBlock, take an icon in "symbol": a Phosphor icon. Find a name with search_icons (by meaning: "haircut", "delivery", "gluten free"), then write only { "name": "scissors" }; saving draws it. Never guess a name. One weight across a page ("weight": regular unless the look is bold; duotone for something softer). An icon should say what its item is about, not decorate it: if nothing fits, leave it out. Never use emoji: when an item still has one (its "icon" field), give it a symbol and clear the emoji.

## Variety

Don't stack the same layout twice in a row, and don't use every block. Change rhythm: a dense block (features, priceList) then an airy one (testimonials spotlight, mediaText). Let the style do the colouring. The "design" guide has the rest: what makes a page look made, not assembled.`;

const design = `How to make a page look designed, not assembled. Read "plan" first, then this with "pages".

Good blocks can still add up to a template: the same shape five times, text after text, everything medium-sized. These rules are what a designer would change.

## The kind of business decides the look

- A place people visit, or people they hire (café, salon, trade, clinic, studio): photographs lead, on flat colour. No glows, gradients or grain; the photos and the type do the work.
- Software and online services: the product leads. Its real screens, showing real work in it (a booking calendar with bookings, not an empty dashboard). A soft glow, with grain, behind one or two sections suits it.

## The first screen

The hero alone fills it, and says what's sold, for whom or where, with one hard fact (a suburb, a price, "open till 11", "free to start"). Its main button sits inside it, a verb and a thing: "Book a table", "Start free".

## One section, one screen

Each section is one idea, about one or two screens tall on a laptop. Too little in it looks sparse: merge it with a neighbour. Too much: split it or cut.

## Show, don't list

- At least every other section carries a picture. Never two text-only sections in a row (features with icons, faq, richText, steps, a plain cta).
- A different picture in every section; never the same photo twice on a page. The product or the place leads the hero and two more sections at most; the rest show other things (the people, the details, the result).
- Each photo in a hero (and its moving photos), mediaText, features item, gallery item, cta, team member, location, stats panel, price list card, post photo (postImage) and custom section Image has \`framing\` beside it (a post's cover: \`coverFraming\`; on their cards only fit, focus, zoom and tone apply): fit (fill, or whole for a logo, a product on white, a screenshot), backing (with whole: frame, or none for no colour either side), focus (center, top, bottom, left, right or a corner like "top left": the part kept in view; top for faces in a group photo), zoom (100 to 250, from the focus: closer on a dish or a detail), ratio (4 / 5, 1 / 1, 3 / 2, 16 / 9, 21 / 9 over the block's own frame), corners (square, round, arch, circle) and tone (natural, mono, warm, tint). Leave it unset unless a photo needs it.
- Prefer the layouts made for photos: features reveal, panels, overlayTop, tiles or alternating over a grid of icons; mediaText over prose; stats panel over a row of numbers.
- Icons are for small practical points. The main offer deserves a photo. A known product's own logo (Instagram, Google, Claude) beats a drawn icon for it.
- Only the owner's photos, or the stand-ins for what they are. Short of photos, make fewer sections rather than more icons, and tell the owner which photos would lift the page.

## One signature moment per page

One section someone remembers (two on a long page); the rest calm. Pick: a hero with a hanging photo (hang), features reveal or panels, a bold band (cta, or mediaText bleed on tone inverse or accent), stats panel over a photo, a testimonials spotlight, a gallery collage or slideshow, a poster hero, or a custom section. If every section shouts, none does.

## Change the shape every section

Each section differs from the one before in at least two of: alignment (centred, left, split), width (inside the page, or edge to edge), density (many small things, or one big thing), background (tone on auto alternates; a photo or a strong tone for one or two). Never two heading-and-grid sections in a row, never three grids of cards on a page.

## Scale and restraint

- In every section one thing is clearly biggest (a heading, a number, a photo, a quote); the rest is small.
- Fewer, stronger: three features beat nine, five real questions beat ten thin ones.
- Proof (the work, a number, a real quote) within the first three sections.
- Dividers, waves, patterns and tilts: once or twice a page, never on neighbours. One accent moment per section. One icon weight and one photo shape per block. No captions explaining a picture.
- Never: everything fading in as it scrolls, moving text, violet, invented quotes or figures.

## Words on a page

Headings name a thing ("Prices", "What we fix"), not a mood. Buttons are a verb and a thing. One main action, repeated: the hero, then the last section, a cta with one button.

## Check before you finish

After each page, read it back (get_document) as a visitor would see it, screen by screen:
1. Does the first screen say what, for whom, one fact, and the main button?
2. Which section is the signature moment? If none, make one.
3. Two neighbours the same shape, or two text-only sections in a row? Change one.
4. A different picture at least every other section?
5. Anything only filling space? Cut it.
Then improve the weakest section before moving on.`;

const siteSetup = `Setting up the site itself: siteSettings, a singleton. Read it with get_singleton and change it with update_singleton, only the fields the job needs.

- name and description: the business's name, and one sentence for search results and link previews.
- businessType: what they are (Café, Plumber, Dentist...). It tells search engines, so their hours, phone and address can show in results.
- phone, email, address, openingHours (a row per day, with closed for days off), hoursNote (public holidays, "by appointment"), socials. These show in the footer and the Contact block, and go to search engines. Fill them once, here.
- navItems, the menu: five or six links at most, named as a customer would look for them (Menu, Services, Prices, About, Contact). A link's dropdown is for a real group (Services > each service). A big dropdown can be split into columns with navHeading rows in its \`children\` (each heading starts a column: "Treatments", "Conditions"). Set \`beside: "posts"\` on a dropdown to show the three newest posts beside its links, once the blog has posts worth reading.
- headerButtons: the one main action (Book now, Get a quote, Call us). Two at most.
- announcement: a strip for something time-bound (holiday hours, an offer). Leave it empty otherwise.
- footerHeading (a closing line set large at the top of the footer on every page) with footerButtons, and footerImage (the footer sits on that photo, darkened); footerColumns, footerText (copyright, a company or tax number), legalLinks (privacy, terms).
- appStoreUrl, playStoreUrl: only for a business with an app.

Leave the look to the owner: theme, style, look (Fine-tune), brandFonts, customCss and each page's, post's and project's own css (applies to that page only). Change them only when asked, and then say what you changed. When asked for custom CSS, aim only at these, since other class names can change:

${cssReferenceText()}

Pages: one "page" document per page, slug "home" for the front page. Make the pages the menu links to, and link to pages by their slug.`;

const seo = `Being found: search engines, maps and link previews.

- Each page's title is what search results and browser tabs show: "Plumber in Brunswick | Coogan & Sons" beats "Home". Under 60 characters.
- Each page's SEO description (its SEO group) is one sentence a searcher would click: what, where, why them. Under 155 characters. Pages without one use siteSettings.description.
- Slugs: short, lowercase, words the customer would search: /services, /menu, /emergency-plumbing. Never change a published page's slug without saying so, because it breaks links to it.
- Name the suburb or city in the hero heading or intro, and in the home page's title, for a local business. Search engines read the page, not your intentions.
- businessType, address, phone and openingHours in siteSettings become structured data search engines use for the map pack. They matter more than any keyword.
- Every image needs a description of what it shows (a gallery image's caption, an image's alt text). It's for people who can't see it, and search engines read it too.
- One hero per page, so one main heading per page.
- A shareImage in siteSettings (1200x630) is what a link to the site shows on social media and in messages.`;

const customSections = `When and how to use composition (Custom section).

Use one where it makes the page better than a block can: the page's signature moment (a poster, a collage of photos and shapes, two things overlapping on purpose, an unusual comparison), or a layout no block makes. For the rest, a block: it follows the style, works on phones and is easy to edit. Tell the owner which custom sections you made and why.

How it's built:
- A composition has columns (compColumn). Each column has a width ("span", in twelfths of the page: 6 is half, 4 a third, 12 the whole width) and holds a list of parts.
- Parts: compLabel, compHeading (asterisks around words set them in the accent), compText (rich "content": paragraphs, lists, bold, italic, links), compList, compTable (rows of cells; header, striped), compQuote, compButtons, compForm (a form reference), compStat, compRating, compImage, compVideo (a silent looping clip, with a poster still), compEmbed (a YouTube, Vimeo, Maps or booking link), compMap (an address; empty is the business address), compIcon, compDivider, compShape, compLogos, compCode, compSpace, and the layouts compStack, compGrid, compBox, compTabs, compAccordion, compCarousel, compMarquee (a moving row: things drifting past; each thing's span sets its width).
- Live content, filled by the site and kept up to date: compPosts (latest posts: source, count, look cards or list). Prefer these to typing the same content by hand.
- Columns on the same row number overlap; use that rarely. Check the order on phones (mobileOrder), where columns stack.
- Give it a "name": it's how the owner finds it in the block list.

What you can style. Every colour is a brand role, never a hex, so it follows the brand:
- The section: width (page, wide, full), height (auto, tall, screen), gap, align, tone, backgroundImage with a scrim, and style (below).
- A column: span, start, row, nudge (-8 to 8, moves it up or down for an offset collage), front, hang (s, m, l: a photo in the bottom row reaching into the next section), align, measure (full, wide, narrow), textAlign, panel (surface, accent, highlight, inverse) with a texture (grid, dots), hideOnPhones, mobileOrder, spanTablet (twelfths on a tablet; the column then flows without start, row or nudge) and spanPhone (full or half: two side by side on a phone).
- compHeading: size s, m, l, xl, display, or giant (as wide as the page); color (ink, accent, accent2, muted); italic; outline (display and giant only); rotate.
- compImage: ratio (4 / 5, 3 / 4, 1 / 1, 4 / 3, 16 / 9, 21 / 9, auto); shape (brand, square, round, arch, circle, none for cut-outs and logos); maxHeight; rotate.
- compShape: circle, square, pill, arch, star (a burst) or rule (a thick line), in accent or accent2, size s, m or l, with rotate. Use it for collage.
- compLabel: look plain or chip. compList: marker dash, check, number, arrow or none. compText: size small, normal or large, with a color.
- rotate is -12 to 12 degrees. Keep tilts to one or two things in a section.
- Containers: compStack (direction column or row, gap, align, justify), compGrid (columns, columnsTablet, columnsPhone, flow rows or masonry, dividers), compBox (a card, with bleed for an edge-to-edge first photo and a link for the whole box), compTabs (placement, look), compCarousel (perView). Each container has a "style" object:
  - ground: tone (none, page, surface, accent, highlight, inverse); fill (linear or radial) with fillTo (bg, surface, accent, accentLight, accentDark, accent2, inverse) and angle; grain, with grainStrength (5 to 100: 20 to 40 reads as texture, more as speckle); texture (grid, dots, lines), with textureFade (edges or down) to fade it out; image with a scrim;
  - frame: padding (s to xl), radius (brand, none, large, pill), border (line, bold), shadow (soft, or hard for an offset print look), minHeight, maxWidth, textAlign, hideOn, exactWidth and exactHeight (rem, only when the presets aren't it);
  - motion: enter (rise, left, right, grow, as it scrolls in) and hover (lift, zoom, or reveal: only the first thing shows until the pointer is over it, like a card that opens its description);
  - a background video (video, with image as its still) as well as a photo;
  - css: declarations scoped to that element only. Use brand variables (var(--accent), var(--ink), var(--radius)) so it follows the brand and survives a style change. Use it freely on the element's own box: shadows, borders, transforms, clip-path, blend modes, sizes. Don't reach into a block's inner class names: they can change.
- Every block, not only this one, has a style object for its background: fill, fillTo, angle, grain, texture, image and css. A radial glow behind one standard block is often all a page needs to feel made, with no custom section at all.

Ideas these make:
- A poster: one giant or display heading, a burst shape tilted beside it, one button.
- A collage: for several photos, use the gallery block's collage layout instead. A custom one: two photos in overlapping columns (the same row, nudge, front), one tilted a few degrees, a shape behind them.
- Cards: a grid of compBox, each with bleed, a photo, a chip label and a heading, and a soft shadow on tone page.
- A badge or a caption on a photo: a compBox with over (top-left … bottom-right, center, or bottom for a caption on a dark fade), the photo first, then the label, or a compStack of heading and text.
- A column that stays while the other scrolls: a column with sticky, beside a long one. A column or container can also enter as it scrolls in.
- compHeading and compText take exactSize (rem) when a preset size won't do.
- A glow band: a section style of fill radial to accentLight, and centred text.

Keep it simple: two or three columns, a few parts each. A custom section the owner can't follow is one they can't keep up. Then look at it in preview_page, phone too.`;

const blog = `How to write and run the site's blog.

## Where things are

- A post is a document of type "post": title, excerpt (the summary, a sentence or two), cover (an image), body, slug, date (YYYY-MM-DD), category and writer. It's served at /blog/<slug>; the blog's list is /blog, newest first by date. The blog's address can be changed (siteSettings.blogPath, e.g. "news"), and old addresses redirect by themselves.
- The body is rich text: paragraphs, "h2" headings, "h3" subheadings, "h4" small headings, quotes ("blockquote"), bullet and numbered lists, bold, italic, "code" (a word or command in running text) and links (a "link" mark: linkType "page" or "post" with a reference, "blog", or "custom" with href; name a page or post by reference rather than its address, so the link follows it if its address changes). Between paragraphs it takes postImage (image, alt, caption, size "text" or "wide"), postEmbed (url of a YouTube, Vimeo, Spotify, SoundCloud or Google Maps link, caption), postBookmark (link: { url } of any web page, shown as a card with that page's title, summary and picture; give only the url, and they are read from the page when the owner opens it), postGallery (images: two or more of { image, alt }, layout "rows" (each whole, rows of one height), "grid" (squares), "masonry" or "slideshow", size "text" or "wide", caption), postButton (a link: linkType page, post, blog or custom, label, appearance), postCallout (a note set apart: text, an optional title and symbol icon, tone "tint" or "line"; for a tip or a date to remember, at most one or two a post), postDivider (style "line", "dots" or "space": a break between parts, not between every heading) and postCode (code, and an optional language label like "Terminal": only for a post that shows code).
- writer references a "postAuthor" document (name, photo, role, bio): their photo and name go under the title and the bio at the end of each of their posts. Make one per person who writes, once, and pick it on each post; never invent a person or their bio.
- category references a "postCategory" document (title, slug, description). One per post at most. Make a category only when there will be several posts in it; a blog with two posts needs none.
- The blog's own name and intro are siteSettings.blogTitle and blogIntro ("News", "Journal", "From the kitchen"). Its layout is siteSettings.blogLayout: featured (the newest beside its summary, the default), spotlight (the newest across the page, then two to a row: for posts with strong photos), pair (the two newest side by side, the first wider), magazine (the newest big with four small beside it), grid (two to a row, big covers), panels (each post in a bordered panel), ruled (a grid divided by hairlines, photos whole: for objects on plain backgrounds) or list. siteSettings.featuredPost (a post reference) keeps one post at the top of the blog's first page, ahead of newer ones; leave it empty for newest first. siteSettings.postLayout places a post's cover: title (under the title, the default), cover (above it) or none (only on lists and shares). A post's own layout field (same values) overrides it for that post. Links of linkType "blog" go to it, and "post" links to one post (a post reference).
- Leave date empty to use today. Give the real date when the owner is moving old posts over.

## Writing a post

- Write in the brand voice (siteSettings.brandVoice), as the owner, about something real: a new dish, a job finished, a change of hours, an event, an answer to a question customers keep asking. Ask for the facts; never invent an event, a price, a quote or a customer.
- Title: specific, under 70 characters, the thing a reader gets ("Our winter menu: six new dishes"), not a pun.
- excerpt: one or two sentences saying what's in it. It's the card's summary and what Google shows.
- Open with the point in the first paragraph. Short paragraphs, an h2 every few paragraphs in a longer post, a list where there's a list. 300 to 800 words is plenty for a small business.
- A cover photo makes the blog look alive: use one the owner gave you (upload_asset) and say which you used. Never a stock photo they didn't choose.
- End with one next step when there is one: a postButton to book, order or get in touch.
- It's a draft until the owner says otherwise. Tell them it's ready to read, and that they can publish it or schedule it from the editor's Publish menu. If you can publish (publish_document is in your tools), offer to, and publish it only on their yes.

## On pages

- Add a Latest posts block (postsBlock) to the homepage once the blog has a few posts: heading "Latest news" or in the owner's words, count 3.
- Add the blog to the menu (siteSettings.navItems, linkType "blog") once there are posts worth reading.`;

export const siteGuides: McpGuide[] = [
	{
		name: 'plan',
		title: 'Planning a page',
		description:
			'First, before building or redoing a page: the facts, the one idea, a shape for this site and a plan section by section. What keeps it from looking like a template.',
		content: planGuide
	},
	{
		name: 'pages',
		title: 'Building pages',
		description:
			'Before building or rewriting any page: which blocks, in what order, which layouts.',
		content: pages
	},
	{
		name: 'design',
		title: 'Making it look designed',
		description:
			'Before building or rewriting any page: what makes a page look made by a designer, not a template, and the check to run after.',
		content: design
	},
	{
		name: 'copywriting',
		title: 'Writing copy',
		description: 'Before writing any words on the site: voice, headlines, buttons, facts.',
		content: copyGuide
	},
	{
		name: 'blog',
		title: 'The blog',
		description: 'Before writing or editing a blog post, or adding the blog to pages and the menu.',
		content: blog
	},
	{
		name: 'site-setup',
		title: 'Setting up the site',
		description: 'Business details, menu, header, footer: everything in siteSettings.',
		content: siteSetup
	},
	{
		name: 'seo',
		title: 'Being found',
		description: 'Page titles, descriptions, slugs and images for search and sharing.',
		content: seo
	},
	{
		name: 'custom-sections',
		title: 'Custom sections',
		description:
			'Every style a custom section and its parts can take (giant and outlined type, tilts, shapes, overlaps, gradients, cards), and when one is the right choice.',
		content: customSections
	}
];
