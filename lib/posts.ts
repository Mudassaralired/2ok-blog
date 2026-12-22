import fs from "fs";
import path from "path";
import matter from "gray-matter";
import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import { slug as githubSlug } from "github-slugger";
import { cloudinaryCrop, cloudinarySrcSet, cloudinaryUrl } from "@/lib/cloudinary";

const POSTS_DIR = path.join(process.cwd(), "content", "posts");

export const SITE_URL = "https://2ok.lol";
const CLOUDINARY = "https://res.cloudinary.com/zhzxqahv/image/upload";

export type PostMeta = {
  slug: string;
  title: string;
  date: string; // ISO date, e.g. "2026-10-16"
  updated?: string; // Optional ISO last-modified date, e.g. "2026-11-20"
  excerpt: string;
  category: string;
  /** Topical-authority cluster, e.g. "wall-decor", "small-living-room". Drives interlinking. */
  cluster: string;
  cover: string; // absolute Cloudinary URL (f_auto,q_auto)
  readingTime: number; // minutes
  wordCount: number;
};

export type Post = {
  meta: PostMeta;
  contentHtml: string;
  /** H2 headings (text + anchor id) for ItemList schema / ToC anchors. */
  headings: { text: string; id: string }[];
};

function readSlugs(): string[] {
  if (!fs.existsSync(POSTS_DIR)) return [];
  return fs
    .readdirSync(POSTS_DIR)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""));
}

function metaFor(slug: string): PostMeta {
  const raw = fs.readFileSync(path.join(POSTS_DIR, `${slug}.md`), "utf8");
  const { data, content } = matter(raw);
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: String(data.title ?? slug),
    date: String(data.date ?? "2026-01-01"),
    ...(data.updated ? { updated: String(data.updated) } : {}),
    excerpt: String(data.excerpt ?? ""),
    category: String(data.category ?? "Decor"),
    cluster: String(data.cluster ?? ""),
    cover: String(data.cover ?? ""),
    readingTime: Math.max(2, Math.round(wordCount / 200)),
    wordCount,
  };
}

/** All posts, newest first. */
export function getAllPosts(): PostMeta[] {
  return readSlugs()
    .map(metaFor)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** Blog index pagination: 12 cards per page. */
export const POSTS_PER_PAGE = 12;

/** Number of blog index pages. Page 1 is /blog; page n > 1 is /blog/page/n. */
export function getTotalPages(): number {
  return Math.max(1, Math.ceil(getAllPosts().length / POSTS_PER_PAGE));
}

/** One page of posts, newest first. Out-of-range pages return []. */
export function getPostsPage(page: number): PostMeta[] {
  const all = getAllPosts();
  return all.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE);
}

/** 1200x630 OG/social image for a post slug. */
export function ogImageFor(slug: string, coverSrc?: string): string {
  if (coverSrc && coverSrc.includes("res.cloudinary.com")) {
    return cloudinaryCrop(coverSrc, 1200, 630);
  }
  return `${CLOUDINARY}/w_1200,h_630,c_fill/f_auto,q_auto/2ok-blog/${slug}/cover`;
}

/** Multi-aspect Schema.org ImageObject crops (16:9, 4:3, 1:1) recommended by
 *  Google Rich Results so mobile SERPs can display crisp photo thumbnails. */
export function schemaImagesFor(
  slug: string,
  coverSrc?: string
): { url: string; width: number; height: number }[] {
  const base =
    coverSrc && coverSrc.includes("res.cloudinary.com")
      ? coverSrc
      : `${CLOUDINARY}/f_auto,q_auto/2ok-blog/${slug}/cover`;
  return [
    { url: cloudinaryCrop(base, 1200, 675), width: 1200, height: 675 },
    { url: cloudinaryCrop(base, 1200, 900), width: 1200, height: 900 },
    { url: cloudinaryCrop(base, 1200, 1200), width: 1200, height: 1200 },
  ];
}

/** Descriptive cover alt text per post (10-15 words). Written from the
 *  actual cover images (visually inspected 2026-10-28). CoverImage and
 *  the OG image both use this map, so a descriptive alt here fixes the
 *  hero alt and the card alt site-wide. */
const COVER_ALTS: Record<string, string> = {
  "halloween-decor-ideas":
    "Moody Halloween porch with orange, white and green pumpkins, eucalyptus and lit black candles on stone steps at dusk",
  "budget-christmas-decor":
    "Cozy Christmas living room with dried-orange-slice tree, stocking-hung fireplace mantel and warm fairy lights",
  "small-living-room-ideas":
    "Bright small living room with cream boucle sofa, round wall mirror and sheer curtains making the space feel larger",
  "diy-wall-decor-beginners":
    "DIY gallery wall with framed pressed botanicals, textured spackle canvas art and macrame hanging above a workbench",
  "christmas-table-decor":
    "A festive Christmas dining table with a long tray centerpiece of candles, greenery and gold ornaments",
  "small-living-room-curtains":
    "A small living room with floor-to-ceiling sheer linen curtains on a rod mounted near the ceiling",
  "small-living-room-coffee-table-ideas":
    "Round oak nesting coffee tables beside a cream loveseat on a cream rug in a small bright living room with terracotta cushions and natural window light",
  "small-living-room-ottoman-ideas":
    "A cream bench storage ottoman with a wooden tray holding two coffee cups in front of a cream sofa with terracotta cushions in a small bright living room",
  "bedroom-wall-decor-ideas":
    "A bedroom with a gallery wall of framed botanical prints and an abstract piece above the bed",
  "above-sofa-wall-decor":
    "A living room with a large abstract painting above a beige sofa, a floor lamp, and a wooden coffee table",
  "basket-wall-decor":
    "Woven seagrass baskets arranged as wall art above a beige sofa",
  "beadboard-accent-wall":
    "A living room with a white beadboard accent wall behind a slipcovered sofa",
  "best-shelving-small-living-room":
    "A small living room with white floating shelves and a wooden ladder shelf beside a grey sofa",
  "board-and-batten-wall":
    "A living room with a vertical board-and-batten accent wall behind a beige sofa",
  "budget-small-living-room-decor":
    "A cozy budget small living room with a floor lamp, a round wall mirror, and a beige loveseat",
  "chalkboard-wall-ideas":
    "A kitchen with a large chalkboard menu wall beside a wooden dining table",
  "christmas-garland-ideas":
    "A fireplace mantel dressed with a lit Christmas garland and hanging stockings",
  "christmas-living-room-decor":
    "A Christmas living room with a lit tree, a garland-dressed fireplace, and a beige sofa",
  "christmas-mantel-decor":
    "Three Christmas mantel styling ideas shown side by side with garlands and stockings",
  "christmas-porch-decor":
    "A Christmas front porch with a wreath on a green door, a plaid throw, and potted evergreens",
  "christmas-tree-alternatives":
    "Christmas tree alternatives including a wall-mounted lit tree and small potted trees",
  "christmas-tree-decorating-ideas":
    "A fully decorated Christmas tree with red ornaments beside a lit fireplace",
  "christmas-wall-decor-ideas":
    "A living room wall decorated with a lit Christmas garland and a wreath above a sofa",
  "damage-free-wall-decor":
    "A damage-free gallery wall of framed prints above a wooden console table",
  "diy-christmas-wreath-ideas":
    "A Christmas wreath with a red bow hanging on a dark blue front door",
  "diy-floating-shelves":
    "Two wooden floating shelves styled with books and plants above a beige sofa",
  "diy-picture-frame-moulding":
    "A dining room wall with white picture-frame moulding panels",
  "diy-plaster-wall-art":
    "An artist studio with a textured plaster canvas on an easel",
  "diy-wall-decor-guide":
    "A living room gallery wall with a plaster arch artwork, framed prints, and a macrame hanging",
  "diy-wall-decor-ideas":
    "A gallery wall with framed art, a macrame hanging, and a terracotta painted arch",
  "diy-wall-stencil-ideas":
    "A living room with a grey geometric stenciled accent wall behind a sofa",
  "dollar-tree-christmas-diy":
    "Dollar Tree Christmas DIY supplies and bottle-brush trees arranged on a wooden table",
  "entryway-wall-decor-ideas":
    "An entryway with a wooden console table, a large round mirror, and a vase of branches",
  "floating-shelf-weight-capacity":
    "A long wooden floating shelf loaded with books above a sofa",
  "frame-matting-guide":
    "Five matted framed art prints arranged on a wall above an armchair",
  "gallery-wall-layouts":
    "A 3x3 grid gallery wall of botanical prints above a beige sofa",
  "gallery-wall-templates":
    "A salon-style gallery wall of mixed frames above a wooden console",
  "limewash-walls":
    "A living room with a textured limewash accent wall behind a linen sofa",
  "macrame-cord-guide":
    "A macrame wall hanging above a worktable with cord spools and knotting supplies",
  "macrame-patterns":
    "A large layered macrame wall hanging in a bedroom corner above a rattan chair",
  "macrame-wall-hanging":
    "A single macrame wall hanging beside a rattan chair and a basket of cord",
  "mini-macrame-decor":
    "Small mini macrame wall hangings above a wooden console table",
  "mirror-wall-decor-ideas":
    "A large arched mirror above a wooden console in a bright living room",
  "painted-arch-accent-wall":
    "A terracotta painted arch accent wall with a console table and lamp",
  "peel-stick-wallpaper-accent-wall":
    "A bedroom with a botanical peel-and-stick wallpaper accent wall",
  "plaster-art-colors":
    "Three textured plaster art panels in cream, terracotta, and green above a sideboard",
  "plaster-art-materials":
    "Three textured plaster art canvases in white and beige leaning against a wall",
  "plaster-art-tools":
    "Plaster art tools laid out flat including trowels, a canvas, tape, and a dust mask",
  "pressed-flower-wall-art":
    "Framed pressed flower art arranged as a gallery wall",
  "removable-wallpaper-ideas":
    "A bedroom with a leafy green removable wallpaper accent wall",
  "renter-friendly-wall-decor":
    "A renter-friendly wall with taped-up prints, leaning frames, and a macrame hanging",
  "shiplap-accent-wall":
    "A living room with a white shiplap accent wall behind a grey sofa",
  "small-gallery-wall-ideas":
    "A small vertical gallery wall of three framed prints beside a bed",
  "small-living-room-color-schemes":
    "A neutral small living room with a beige sofa, a floor lamp, and soft curtains",
  "small-living-room-furniture-arrangement":
    "A small living room arranged with a sofa and two rattan chairs around a coffee table",
  "small-living-room-layout-mistakes":
    "A small living room with a sofa, rattan chairs, and a round coffee table",
  "small-living-room-layouts":
    "A small living room layout with a wall-mounted TV and a grey sofa",
  "small-living-room-lighting":
    "A small living room at night lit by warm lamps and a backlit TV",
  "small-living-room-paint-colors":
    "A small living room with paint swatch cards fanned out on the coffee table",
  "small-living-room-rug-size":
    "A living room rug sized under a sofa and coffee table with a measuring tape on the floor",
  "small-living-room-sofa":
    "A beige small-space sofa with green cushions beside a black floor lamp",
  "small-living-room-storage":
    "A small living room with wall shelves, woven baskets, and a storage ottoman",
  "small-living-room-storage-ideas":
    "A small living room with wall shelves, woven baskets, and a storage ottoman",
  "small-living-room-tv-layout":
    "A small living room TV layout with a console under a wall-mounted TV opposite a sofa",
  "tapestry-wall-hanging":
    "A geometric woven tapestry hanging above a sofa in a warm living room",
  "textured-plaster-art":
    "A large arched textured plaster artwork above a wooden sideboard",
  "thrifted-frame-flips":
    "Empty thrifted picture frames in black, gold, and green with paint supplies on the floor",
  "thrifted-frame-makeover":
    "A gallery wall of empty made-over frames in black, gold, and natural wood",
  "washi-tape-wall-art":
    "A geometric washi tape triangle pattern on a bedroom wall above a bed",
  "wood-slat-accent-wall":
    "A living room with a vertical wood slat accent wall and a wall-mounted TV",
  "diy-geometric-accent-wall":
    "Living room with a bold terracotta, navy and cream geometric triangle accent wall above a beige sofa",
  "staircase-wall-decor-ideas":
    "Wooden staircase with a diagonal gallery wall of framed photos following the rise of the stairs",
  "diy-wall-mural-ideas":
    "Bedroom with a large hand-painted botanical leaf mural in sage and terracotta behind a wooden bed",
  "christmas-front-door-decor":
    "Red front door at dusk with a large evergreen Christmas wreath, garland frame and glowing lanterns",
  "diy-string-art-wall-decor":
    "Wooden board with a terracotta and cream string art heart hanging above a wooden console",
  "diy-photo-wall-ideas":
    "Grid of nine black-framed family photographs above a beige sofa in a bright living room",
  "diy-wall-planter-ideas":
    "Terracotta pots with trailing pothos plants mounted on a wooden rail on a cream wall",
  "christmas-stocking-display-ideas":
    "Five red and cream knitted Christmas stockings hanging from a wooden mantel with garland and fairy lights",
  "hallway-wall-decor-ideas":
    "Narrow hallway with sage-green board-and-batten panelling, round mirror, framed prints and patterned runner rug",
  "small-living-room-wall-decor-ideas":
    "Small living room sofa wall with large arched mirror, framed botanical prints and a floating shelf with leaning art",
  "diy-paper-wall-decor":
    "Cream wall decorated with a diagonal cluster of three-dimensional paper flowers and butterflies in blush pink and terracotta above a sofa",
  "christmas-window-decor-ideas":
    "Living-room window at night framed with evergreen garland and fairy lights, a lit wreath and hanging paper snowflakes",
  "kitchen-wall-decor-ideas":
    "Bright farmhouse kitchen wall with open wood shelves, framed herb prints, a chalkboard menu sign and glass jars",
  "boho-wall-decor-ideas":
    "Woven basket gallery wall with a rattan sunburst mirror, cream macrame hanging and a terracotta plant pocket above a sofa",
  "bathroom-wall-decor-ideas":
    "Bright bathroom with above-toilet wood shelves, rolled towels, framed botanical prints, a trailing plant and an arched backlit mirror",
  "christmas-staircase-decor":
    "Wooden staircase with deep evergreen garland, warm fairy lights, red velvet bows, stockings and lanterns at the newel post",
  "diy-pallet-wall-decor":
    "Rustic pallet wood accent wall with mixed-tone reclaimed boards, neutral sofa and shelf with plants in warm light",
  "diy-fabric-wall-art":
    "Bright living room with large terracotta and cream floral fabric panel above a neutral sofa",
  "small-living-room-accent-wall-ideas":
    "Bright small living room with deep green accent wall behind a pale sofa and large framed botanical print",
  "christmas-kitchen-decor-ideas":
    "Festive farmhouse kitchen with low greenery and candle tray centrepiece on the island and garland on cabinet tops",
  "dining-room-wall-decor-ideas":
    "Warm dining room wall with a large framed botanical print above a dark wood sideboard, flanked by brass sconces",
  "home-office-wall-decor-ideas":
    "Bright home office with a white desk, oak slat wall, three framed abstract prints and a floating shelf",
  "minimalist-wall-decor-ideas":
    "Calm minimalist living room with one oversized beige abstract canvas above a pale grey sofa and an arched leaning mirror",
  "christmas-bedroom-decor-ideas":
    "Cosy Christmas bedroom with a tartan throw on a white bed, evergreen garland with fairy lights over the headboard and a lit mini tree",
  "diy-accent-wall-paint-ideas":
    "Deep forest-green painted accent wall behind a cream sofa in a bright living room",
  "modern-farmhouse-wall-decor":
    "White shiplap feature wall with oak shelves, ceramics and black sconces in a farmhouse living room",
  "large-wall-decor-ideas":
    "Oversized abstract canvas in terracotta and cream above a long sofa on a large living room wall",
  "christmas-dining-room-decor":
    "Christmas dining table with low evergreen centerpiece, taper candles and a glowing chandelier",
  "diy-embroidery-hoop-wall-art":
    "A wooden embroidery hoop with pink and terracotta wildflowers stitched on cream linen, leaning on a light oak shelf against a terracotta plaster wall beside a small vase of dried flowers",
  "diy-plate-wall-decor":
    "A grid of nine hand-painted decorative plates in terracotta, cream, sage green and dusty blue with floral and geometric patterns, hung on a cream wall above a linen sofa with terracotta cushions",
  "small-living-room-mirror-ideas":
    "Tall arched mirror with a black frame leaning against a cream wall beside a terracotta sofa, reflecting a bright window",
  "christmas-entryway-decor-ideas":
    "Christmas entryway with a half-moon console table, round mirror with a berry wreath, lit garland, brass lanterns and a layered rug",
  "diy-wall-clock-decor-ideas":
    "Large round pallet-wood wall clock with black Roman numerals above a beige linen sofa with terracotta cushions",
  "diy-wall-sconce-ideas":
    "Warm brass wall sconces with cream shades flanking a round mirror above a wooden sideboard at dusk",
  "nursery-wall-decor-ideas":
    "Boho nursery with a blush and terracotta crochet rainbow above a white crib beside a wooden rocking chair",
  "diy-christmas-advent-calendar":
    "Red and cream fabric advent calendar with 24 numbered pockets beside a lit Christmas tree and armchair",
  "diy-woven-wall-hanging-ideas":
    "Handwoven wall hanging in cream, rust and sage yarn with a geometric pattern and long fringe, hung from a driftwood branch above a linen sofa",
  "diy-pegboard-wall-decor":
    "Sage-green painted pegboard with wooden shelves, framed botanical prints, woven baskets and trailing plants above a cream linen sofa",
  "diy-dried-flower-wall-decor":
    "Dried flower hoop wall hanging with lavender, eucalyptus and pampas beside a tall terracotta vase of pampas grass above a cream sofa",
  "diy-christmas-gallery-wall-ideas":
    "Christmas gallery wall in a 3 by 3 grid of framed snowflakes, tree art, sheet music and a family photo wreath under a lit pine garland above a cream sofa",
  "diy-shadow-box-wall-decor":
    "Deep dark-wood shadow box with dried flowers, ticket stubs and small keepsakes on a warm cream wall",
  "diy-fairy-light-wall-decor":
    "Bedroom wall with warm-white fairy lights draped in soft waves above a bed with cream linen bedding",
  "diy-terracotta-pot-wall-decor":
    "Terracotta pots hanging on a cream wall in rope macramé holders with trailing green plants, above a wooden sideboard",
  "diy-christmas-village-display":
    "Miniature Christmas village with lit ceramic houses, bottle-brush trees and cotton snow on a wooden mantel with warm fairy lights",
  "kids-room-wall-decor-ideas":
    "Bright kids bedroom wall with a colourful DIY art gallery of framed children's drawings in matching light-wood frames above a white picture ledge holding books, in soft daylight",
  "diy-moss-wall-art":
    "Large framed preserved moss wall art panel above a sofa in a bright living room, mixed green sheet and reindeer moss in an organic pattern within a wooden frame",
  "diy-wooden-sign-wall-decor":
    "A large rustic wooden plank sign with no lettering hanging above a beige linen sofa, layered with a small green wreath and two framed botanical prints in warm natural daylight",
  "diy-christmas-wall-hanging-ideas":
    "A cosy living room wall with a handmade red felt Christmas banner with cream felt trees, a macramé wall hanging with wooden beads, and a pine garland with warm fairy lights on a terracotta wall",
  "rustic-wall-decor-ideas":
    "A warm rustic living-room wall with a reclaimed-wood GATHER sign, woven basket wall and a driftwood shelf holding a mason-jar candle above a linen sofa with terracotta cushions",
  "scandinavian-wall-decor-ideas":
    "Three light-wood frames with botanical line-art prints and a woven wall hanging above a cream sofa with a terracotta cushion in a bright Scandinavian living room",
  "industrial-wall-decor-ideas":
    "Black iron pipe shelves with warm Edison cage bulbs on an exposed red-brick loft wall, with books, plants and terracotta pots in soft window light",
  "diy-christmas-tree-skirt-ideas":
    "A decorated Christmas tree with a handmade white faux-fur tree skirt and wrapped presents in terracotta and cream",
  "diy-metal-wall-decor-ideas":
    "Copper pipe diamond sculpture and wire home word art above a terracotta sofa",
  "diy-mason-jar-wall-decor":
    "Six mason jars with fairy lights on a wooden board above a cream sofa",
  "diy-driftwood-wall-decor":
    "Large driftwood branch with cream macramé hanging above a white sofa with terracotta cushions",
  "diy-christmas-centerpiece-ideas":
    "Long Christmas dining table with evergreen tray centrepiece, tall candles, gold ornaments and fairy lights",
  "diy-air-dry-clay-wall-decor":
    "Minimalist cream clay tiles and a moon-phase clay hanging on a warm terracotta plaster wall above a light oak sideboard with a vase of dried pampas grass",
  "diy-yarn-wall-hanging":
    "Cream, terracotta and sage yarn tassel wall hanging on a wooden dowel above a beige linen sofa in a bright boho living room",
  "diy-wood-bead-wall-decor":
    "Layered wooden bead garlands with cream tassels hanging from a driftwood branch on a terracotta bedroom wall above a bed with cream linen bedding",
  "christmas-tree-topper-ideas":
    "A lit Christmas tree crowned with a glowing gold star and a large red velvet bow in a cozy living room with terracotta walls and a cream sofa",
  "diy-seashell-wall-decor":
    "A bright coastal living room wall with a framed seashell shadowbox display, a round seashell mirror and a shell garland draped across a wooden mantel above terracotta pots",
  "diy-cork-wall-decor":
    "A living room feature wall of natural cork hexagon tiles in terracotta and cream tones above a wooden sideboard with a terracotta vase of pampas grass",
  "diy-rope-wall-decor":
    "A coiled jute rope sunburst wall art, a terracotta and cream rope rainbow and a sailor-knot hanging above a terracotta sofa in a bright coastal living room",
  "christmas-candle-decor-ideas":
    "Three white pillar candles in glass hurricane holders glowing on a wooden mantel dressed with pine garland, red berries, pine cones and brass lanterns",
  "diy-felt-wall-decor":
    "Layered terracotta, blush and cream felt flowers with a felt moon-phase and tassel garland above a linen sofa in a bright living room",
  "diy-concrete-wall-decor":
    "Nine handmade concrete relief tiles with geometric patterns in grey, terracotta and sage arranged in a grid on a cream living-room wall above a terracotta sofa",
  "dorm-room-wall-decor-ideas":
    "A photo grid clipped to warm string lights above a dorm room bed with terracotta bedding and cream pillows on a sage-green wall",
  "christmas-outdoor-decor-ideas":
    "A house front at dusk with warm-white roofline lights, a lit wreath with a red bow on the wooden front door, glowing lanterns lining the stone steps, and a decorated Christmas tree in a wicker basket, with light snow on the terracotta-tiled roof",
  "living-room-wall-decor-ideas":
    "A bright living room with a large gallery wall of framed botanical and abstract prints in terracotta, cream and sage above a cream linen sofa with green and terracotta cushions, sunlight streaming through a tall window",
  "teen-bedroom-wall-decor-ideas":
    "A bright teen bedroom with a photo-collage gallery wall of framed landscape prints above a wooden bed with sage green bedding, warm fairy lights draped along the top of the wall",
  "diy-book-page-wall-art":
    "A framed layered book-page peony beside a sunburst mirror of rolled book pages on a cream living-room wall above a linen sofa",
  "christmas-bathroom-decor-ideas":
    "A bright guest bathroom at Christmas with a pine garland draped across a large mirror, a small lit Christmas tree on the marble counter, and folded red and cream towels in warm daylight",
  "diy-resin-wall-art":
    "Glossy blue resin ocean wave wall art with white foam lacing hanging above a cream sofa with terracotta cushions in a bright living room",
  "diy-vinyl-record-wall-art":
    "Nine hand-painted vinyl records in a 3x3 grid above a cream sofa in a warm terracotta living room",
  "diy-punch-needle-wall-art":
    "A punch needle rainbow wall hanging with cream fringe above a wooden console in a cosy living room",
  "christmas-shelf-decor-ideas":
    "Christmas-styled wooden floating shelves with a pine garland, a frosted mini tree in a terracotta pot, warm fairy lights, stacked books and battery candles in a cosy living room",
  "diy-mosaic-wall-art":
    "A geometric mosaic sunburst wall panel in terracotta, sage and cream tiles above a rust sofa in a bright living room",
  "diy-acrylic-pour-wall-art":
    "A large acrylic pour canvas with flowing terracotta, sage, cream and gold marble swirls above a cream sofa in a bright living room",
  "diy-suncatcher-wall-decor":
    "Five beaded crystal suncatchers hanging in a sunny window casting rainbow light across a terracotta wall above a wooden sideboard",
  "christmas-gift-wrapping-ideas":
    "Kraft-wrapped Christmas gifts with burgundy ribbon, dried orange slices and greenery piled under a lit tree with dried orange ornaments",
  "diy-canvas-wall-art":
    "Large handmade textured arch canvas wall art in warm cream and terracotta tones hanging above a linen sofa in natural daylight",
  "diy-christmas-ornaments":
    "Evergreen Christmas tree decorated with handmade dried orange slices, salt dough stars and cream ribbon ornaments in warm fairy light",
  "diy-wood-slice-wall-art":
    "Cluster of natural sanded wood slices arranged as organic wall art above a wooden console in a warm living room",
  "picture-ledge-wall-decor":
    "Two slim oak picture ledges layered with overlapping framed botanical prints and ceramics above a neutral sofa",
  "diy-paper-quilling-wall-art":
    "A quilled paper mandala in terracotta, cream, sage green and gold inside a dark wooden shadow box frame above a light wooden console table with a vase of dried pampas grass",
  "diy-decoupage-wall-art":
    "A decoupage wall art canvas with layered vintage botanical paper cutouts hanging above a terracotta sofa in a warm living room",
  "diy-abstract-wall-art":
    "A large bold abstract canvas in terracotta, sage and ochre hanging above a cream linen sofa in a bright living room",
  "christmas-lights-decor-ideas":
    "A two-story house glowing with warm white Christmas lights along the roofline, windows and porch at dusk, with a lit wreath on the front door and snow on the lawn",
  "diy-crochet-wall-hanging":
    "Terracotta and cream crochet wall hanging with long tassels above a beige sofa in a sunlit living room",
  "diy-rattan-wall-decor":
    "Rattan sunburst mirror with woven basket gallery wall above a cream sofa in warm sunlight",
  "diy-collage-wall-art":
    "Framed mixed-media collage of torn book pages, fabric and dried flowers above a cream sofa",
  "christmas-decor-ideas-for-small-spaces":
    "Slim pencil Christmas tree with warm lights and terracotta ornaments beside a small cream sofa",
  "diy-bottle-cap-wall-art":
    "Colourful bottle cap mosaic mandala on a warm cream wall above a wooden console table",
  "diy-cd-wall-art":
    "Iridescent CD mosaic wall panel catching the light on a pale blush wall above a cream sofa",
  "diy-popsicle-stick-wall-art":
    "Geometric popsicle stick hexagon wall art in warm wood tones on a white wall above a reading nook",
  "minimalist-christmas-decor":
    "Minimalist Christmas living room with a slim tree, warm white lights, wooden ornaments and a paper star in the window",
  "diy-paper-flower-wall-art":
    "Giant blush pink and cream paper flower wall panel above a beige sofa in a bright living room",
  "diy-wood-wall-art":
    "Geometric wood slat wall art in mixed wood tones above a cream sofa beside an olive tree",
  "diy-wall-planters":
    "Wall planters with trailing pothos in white pots and wooden boxes above a cream sofa",
  "diy-christmas-wall-art":
    "Gallery wall of six framed Christmas prints with snowy trees and red reindeer above a beige sofa beside a lit tree",
  "diy-button-wall-art":
    "A framed button tree wall art with colourful buttons above a grey sofa in a bright living room",
  "diy-map-wall-art":
    "A large framed vintage world map above a beige sofa with terracotta cushions in a sunlit living room",
  "diy-twig-wall-art":
    "A large round twig and twine wall art piece above a wooden console in a bright living room",
  "diy-christmas-pinecone-decor":
    "A stone fireplace mantel with a frosted pinecone garland and candles beside a Christmas tree with pinecone ornaments",
  "diy-paper-mache-wall-art":
    "Large terracotta and cream paper mache sunburst wall art above a light linen sofa in a bright white living room",
  "diy-copper-pipe-wall-decor":
    "Geometric copper pipe wall shelf with trailing plants on a dark green dining-room wall above a warm wood table",
  "diy-bamboo-wall-decor":
    "Bamboo pole sunburst mirror above a rattan headboard on a warm beige bedroom wall in soft morning light",
  "christmas-ribbon-decor-ideas":
    "Cosy Christmas living room with a large tree dressed in cascading red velvet ribbon, warm white lights, cream sofa and glowing stone fireplace",
  "diy-leather-wall-decor":
    "Cognac-tan leather wall hanging with fringe on a wooden dowel above a linen sofa in a sunlit living room",
  "diy-denim-wall-decor":
    "Denim patchwork wall hanging with frayed denim feathers above a wooden craft desk with thread spools and scissors",
  "diy-glass-bottle-wall-decor":
    "Six painted glass bottles in amber, green and cobalt blue mounted as wall vases with dried flowers on a sage-green wall above a wooden dining table in a sunlit kitchen",
  "diy-christmas-table-runner-ideas":
    "Red and green plaid Christmas table runner down the centre of a wooden dining table set with candles, evergreen garland, pinecones and red berries",
  "diy-burlap-wall-decor":
    "Natural burlap wall hanging with fringed edge on a wooden dowel above a linen sofa in a sunlit living room",
  "diy-pebble-wall-decor":
    "Framed pebble tree wall art with grey and cream river stones and a twig trunk in a wooden shadow-box frame above a beige sofa",
  "diy-jute-wall-decor":
    "Woven jute wall hanging with long fringe on a wooden dowel above a rattan armchair in a sunlit boho living room",
  "christmas-napkin-folding-ideas":
    "Green cloth napkins folded into standing Christmas trees on white plates at a candlelit Christmas dinner table with red and gold decorations",
  "diy-cardboard-wall-decor":
    "Layered geometric cardboard wall panels in kraft and cream on a terracotta living room wall above a cream sofa with terracotta cushions",
  "diy-dreamcatcher-wall-decor":
    "Large white boho dreamcatcher with a woven web, macrame fringe and cream feathers hanging above a bed with terracotta bedding against a warm terracotta wall",
  "diy-feather-wall-decor":
    "Oversized cream macrame feather wall hanging above a rattan bed in a bright boho bedroom with terracotta pillows and white walls",
  "diy-pom-pom-wall-decor":
    "A boho pom-pom wall hanging with cream, terracotta and dusty pink yarn pom-poms on a wooden branch above a bed with cream linen bedding against a sage green wall",
  "diy-hat-wall-decor":
    "Staggered hat wall of straw sun hats, tan and terracotta felt fedoras and cream caps on wooden pegs above an entryway bench with a woven basket",
  "cozy-winter-living-room-ideas":
    "Cozy winter living room with cream boucle sofa, chunky knit throw, rust velvet cushions, warm lamps and flameless candles on a round ottoman",
  "diy-tassel-wall-decor":
    "Cream, terracotta and dusty pink yarn tassels hanging in staggered rows from a driftwood branch on a terracotta wall above a cream linen sofa",
  "diy-christmas-gift-tags":
    "Flat lay of handmade Christmas gift tags — stamped kraft tags, white clay tags, wood slice tags and dried orange slice tags — arranged on cream linen with twine, cinnamon sticks and pine sprigs",
};

export function coverAlt(slug: string, fallback: string): string {
  return COVER_ALTS[slug] ?? fallback;
}

/** FAQ items parsed from an article's FAQ section, for FAQPage JSON-LD.
 *  Two formats exist on the site and both are handled: newer articles use
 *  `### Question` headings, older ones use a bold `**Question?**` line.
 *  A bold line only counts as a question when it is the whole line and
 *  ends with `?` — bold lead-ins inside answers (e.g. `**Note:** ...`)
 *  have text after the closing `**` and are left alone. */
export type FaqItem = { question: string; answer: string };

function stripMarkdown(s: string): string {
  return s
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function getFaqItems(slug: string): FaqItem[] {
  const file = path.join(POSTS_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, "utf8");
  const body = raw.replace(/^---\n[\s\S]*?\n---\n/, "");
  const lines = body.split("\n");
  let start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^## (FAQ|Frequently asked questions)\s*$/.test(lines[i])) {
      start = i + 1;
      break;
    }
  }
  if (start < 0) return [];
  const items: FaqItem[] = [];
  let question = "";
  let answerLines: string[] = [];
  const flush = () => {
    const answer = stripMarkdown(answerLines.join(" "));
    if (question && answer) items.push({ question, answer });
    answerLines = [];
  };
  for (let i = start; i < lines.length; i++) {
    const line = lines[i];
    if (/^## /.test(line)) break;
    const h3 = line.match(/^###\s+(.+?)\s*$/);
    const bold = line.match(/^\*\*(.+?\?)\*\*\s*$/);
    if (h3 || bold) {
      flush();
      question = stripMarkdown((h3 ?? bold)![1]);
      continue;
    }
    if (question) answerLines.push(line);
  }
  flush();
  return items;
}

/** Minimal hast node shape — enough for the pin-button transform below
 *  without adding hast/unist type packages. */
type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  value?: string;
};

/** Rehype plugin:
 *  1) Wrap every article-body image in `.pin-figure` with a "Pin it" link,
 *     plus responsive Cloudinary srcset/sizes, intrinsic 1200x800 dimensions,
 *     and native `loading="lazy"` + `decoding="async"` for below-the-fold speed.
 *  2) Wrap every GFM `<table>` in a keyboard-scrollable `.table-wrapper`
 *     (`tabindex="0"`, `role="region"`, `aria-label`) for responsive mobile UX. */
function rehypeEnhanceArticle(options: { pageUrl: string; pageTitle: string }) {
  const { pageUrl, pageTitle } = options;
  return (tree: HastNode) => {
    const visit = (node: HastNode, inLink: boolean) => {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        const childInLink =
          inLink || (child.type === "element" && child.tagName === "a");
        if (child.type === "element" && child.tagName === "table") {
          node.children[i] = {
            type: "element",
            tagName: "div",
            properties: {
              className: ["table-wrapper"],
              tabIndex: 0,
              role: "region",
              ariaLabel: "Article comparison table",
            },
            children: [child],
          };
          continue;
        }
        if (
          !inLink &&
          child.type === "element" &&
          child.tagName === "img" &&
          typeof child.properties?.src === "string"
        ) {
          const rawSrc = child.properties.src;
          const media = rawSrc.startsWith("http")
            ? rawSrc
            : `${SITE_URL}${rawSrc.startsWith("/") ? "" : "/"}${rawSrc}`;
          const alt =
            typeof child.properties.alt === "string"
              ? child.properties.alt
              : "";
          const srcSet = cloudinarySrcSet(rawSrc, [480, 800, 1200]);
          child.properties = {
            ...child.properties,
            src: cloudinaryUrl(rawSrc, 1200),
            ...(srcSet
              ? {
                  srcSet,
                  sizes: "(max-width: 768px) 100vw, 768px",
                }
              : {}),
            width: 1200,
            height: 800,
            loading: "lazy",
            decoding: "async",
          };
          const pinHref =
            "https://www.pinterest.com/pin/create/button/?" +
            `url=${encodeURIComponent(pageUrl)}` +
            `&media=${encodeURIComponent(media)}` +
            `&description=${encodeURIComponent(alt || pageTitle)}`;
          node.children[i] = {
            type: "element",
            tagName: "span",
            properties: { className: ["pin-figure"] },
            children: [
              child,
              {
                type: "element",
                tagName: "a",
                properties: {
                  className: ["pin-btn"],
                  href: pinHref,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  ariaLabel: "Save this image on Pinterest",
                },
                children: [{ type: "text", value: "Pin it" }],
              },
            ],
          };
        } else {
          visit(child, childInLink);
        }
      }
    };
    visit(tree, false);
  };
}

/** Full post including rendered HTML (H2s carry id anchors via rehype-slug). */
export async function getPost(slug: string): Promise<Post | null> {
  const file = path.join(POSTS_DIR, `${slug}.md`);
  if (!fs.existsSync(file)) return null;
  const raw = fs.readFileSync(file, "utf8");
  const { content } = matter(raw);
  const meta = metaFor(slug);
  const processed = await remark()
    .use(remarkGfm)
    .use(remarkRehype)
    // Custom hast plugin: cast keeps unified's processor generics (typed
    // for the mdast input tree) from rejecting a hast-tree transformer.
    .use(rehypeEnhanceArticle as never, {
      pageUrl: `${SITE_URL}/blog/${slug}`,
      pageTitle: meta.title,
    })
    .use(rehypeSlug)
    .use(rehypeStringify)
    .process(content);
  // Headings for schema/ToC — ids generated with the same github-slugger
  // algorithm rehype-slug uses, so anchors match the rendered HTML.
  const headings = [...content.matchAll(/^##\s+(.+)$/gm)].map((m) => ({
    text: m[1].trim(),
    id: githubSlug(m[1].trim()),
  }));
  return { meta, contentHtml: processed.toString(), headings };
}

/** All categories with post counts, most posts first. */
export function getAllCategories(): { name: string; count: number; slug: string }[] {
  const counts = new Map<string, number>();
  for (const p of getAllPosts()) {
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count, slug: slugify(name) }))
    .sort((a, b) => b.count - a.count);
}

export function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function postsInCategory(categorySlug: string): PostMeta[] {
  return getAllPosts().filter((p) => slugify(p.category) === categorySlug);
}

/** Topical-authority clusters: curated topic hubs, finer than categories. */
export type ClusterInfo = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  /** Short meta description (≤145 chars) so hub + paginated pages stay
   *  under 155 chars in search results. On-page copy keeps `description`. */
  metaDescription: string;
};

const CLUSTERS: ClusterInfo[] = [
  {
    slug: "wall-decor",
    name: "DIY Wall Decor",
    tagline: "Our biggest topic",
    description:
      "Step-by-step tutorials and budget ideas for plaster art, gallery walls, macramé, thrifted frames, and renter-friendly projects — the heart of 2ok Home.",
    metaDescription:
      "DIY wall decor ideas on a budget: plaster art, gallery walls, macramé and renter-friendly projects, with step-by-step tutorials.",
  },
  {
    slug: "small-living-room",
    name: "Small Living Room",
    tagline: "Small spaces, big ideas",
    description:
      "Layouts, furniture picks, paint colors, lighting, and storage ideas that make compact living rooms feel twice as big.",
    metaDescription:
      "Small living room ideas: layouts, furniture, paint colors and storage that make compact rooms feel twice as big.",
  },
  {
    slug: "christmas-decor",
    name: "Christmas Decor",
    tagline: "Seasonal on a budget",
    description:
      "Budget-friendly Christmas ideas — mantels, porches, tree alternatives, and dollar-store DIYs that look anything but cheap.",
    metaDescription:
      "Budget Christmas decor ideas: mantels, porches, tree alternatives and dollar-store DIYs that look anything but cheap.",
  },
  {
    slug: "halloween",
    name: "Halloween Decor",
    tagline: "Cozy, not tacky",
    description: "Elegant Halloween decor ideas for a cozy autumn home.",
    metaDescription: "Elegant Halloween decor ideas for a cozy autumn home.",
  },
];

/** All clusters that have at least one article, most articles first. */
export function getAllClusters(): (ClusterInfo & { count: number })[] {
  const posts = getAllPosts();
  return CLUSTERS.map((c) => ({
    ...c,
    count: posts.filter((p) => p.cluster === c.slug).length,
  }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function getCluster(clusterSlug: string) {
  return getAllClusters().find((c) => c.slug === clusterSlug);
}

export function postsInCluster(clusterSlug: string): PostMeta[] {
  return getAllPosts().filter((p) => p.cluster === clusterSlug);
}

export function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
