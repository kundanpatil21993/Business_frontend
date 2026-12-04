import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownRight,
  Boxes,
  Building2,
  Check,
  ClipboardList,
  ChevronDown,
  FileCheck2,
  GraduationCap,
  Armchair,
  BookOpen,
  CookingPot,
  FlaskConical,
  Monitor,
  PackageCheck,
  PencilRuler,
  Search,
  ShieldCheck,
  Shirt,
  SprayCan,
  ShoppingBasket,
  Sparkles,
  Trophy,
} from "lucide-react";
import BusinessEnquiryForm from "@/features/business-client/landing/BusinessEnquiryForm";
import BusinessHeader from "@/features/business-client/landing/BusinessHeader";
import BusinessReveal from "@/features/business-client/landing/BusinessReveal";

export const metadata = {
  title: "Business & Institutional Supplies | GOPAPER",
  description:
    "Explore GoPaper's sourcing options for school uniforms, learning materials, classroom supplies, labs, office essentials and more.",
};

const solutions = [
  {
    title: "Uniforms, Shoes & Bags",
    description:
      "Request schoolwear and student carry essentials based on your institution's specifications and preferred options.",
    image: "/business/uniforms-bags.webp",
    imageAlt: "School uniforms, shoes and student bags arranged together",
    icon: Shirt,
    items: ["School uniforms", "Student shoes", "School bags", "Size and style requirements"],
  },
  {
    title: "Textbooks & Notebooks",
    description:
      "Share your grade, subject or stationery list and ask us to check sourcing options for classroom learning materials.",
    image: "/cat-notebooks.JPG",
    imageAlt: "A range of notebooks for learning and note-taking",
    icon: BookOpen,
    items: ["Notebooks and registers", "Textbooks and workbooks", "Grade-wise lists", "Learning materials"],
  },
  {
    title: "Stationery & Classroom Supplies",
    description:
      "Everyday classroom and teaching essentials can be combined into a requirement tailored to your school.",
    image: "/business/Stationery%20%26%20classroom%20supplies.webp",
    imageAlt: "Pens, pencils, rulers and other classroom stationery",
    icon: PencilRuler,
    items: ["Pens, pencils and erasers", "Art and craft materials", "Geometry instruments", "Teaching supplies"],
  },
  {
    title: "Sports, Play & Activity Equipment",
    description:
      "Tell us what your physical education, play or activity program needs and we can explore suitable products.",
    image: "/business/sports-equipment.webp",
    imageAlt: "Sports and activity equipment for a school",
    icon: Trophy,
    items: ["Sports equipment", "Playground and activity items", "Physical education essentials", "Product specifications"],
  },
  {
    title: "School Furniture & Fixtures",
    description:
      "Request furniture and functional fixtures for learning and shared spaces, subject to requirements and sourcing availability.",
    image: "/business/school-furniture.webp",
    imageAlt: "School furniture and classroom fixtures",
    icon: Armchair,
    items: ["Classroom furniture", "Library and study furniture", "Storage and fixtures", "Space-specific requirements"],
  },
  {
    title: "IT & Smart Classroom Equipment",
    description:
      "Share your classroom technology requirements for product identification and availability checks.",
    image: "/business/smart-classroom.webp",
    imageAlt: "Technology set up for a smart classroom",
    icon: Monitor,
    items: ["Classroom display equipment", "Computers and accessories", "Audio-visual essentials", "Specified IT products"],
  },
  {
    title: "Laboratory Equipment & Supplies",
    description:
      "We can review a lab requirement list and check sourcing options for suitable equipment and consumables.",
    image: "/business/laboratory_supplies.webp",
    imageAlt: "Laboratory equipment and supplies for education",
    icon: FlaskConical,
    items: ["Educational lab equipment", "Lab consumables", "Safety essentials", "Curriculum-based lists"],
  },
  {
    title: "Housekeeping & Hygiene Supplies",
    description:
      "Include day-to-day cleaning and hygiene products in your institutional sourcing enquiry.",
    image: "/business/hygiene-supplies.webp",
    imageAlt: "Cleaning and hygiene supplies organized for an institution",
    icon: SprayCan,
    items: ["Cleaning products", "Washroom supplies", "Waste-management essentials", "Facility consumables"],
  },
  {
    title: "Canteen & Kitchen Essentials",
    description:
      "Ask about kitchen and cafeteria products by sharing the items, quantities and specifications you need.",
    image: "/business/canteen_kitchen.webp",
    imageAlt: "Kitchen and canteen equipment",
    icon: CookingPot,
    items: ["Kitchen equipment", "Food-service essentials", "Storage products", "Cafeteria requirements"],
  },
  {
    title: "Office & Organization Supplies",
    description:
      "Keep everyday office and administration requirements on the same enquiry as your institutional orders.",
    image: "/business/Office%20supplies.webp",
    imageAlt: "Paper, folders and stationery for an office",
    icon: Building2,
    items: ["Files and folders", "Paper and registers", "Desk accessories", "Writing and presentation supplies"],
  },
  {
    title: "Customized Student Kits",
    description:
      "Share class-wise lists and preferred products to explore a stationery kit configuration for your school.",
    image: "/business/Customized%20school%20kits.webp",
    imageAlt: "Customized school kit with stationery selected for students",
    icon: ClipboardList,
    items: ["Institution-specific lists", "Grade-wise product selection", "Brand preferences", "Kit quantity requirements"],
  },
  {
    title: "Bulk & Custom Product Sourcing",
    description:
      "Consolidate product specifications and quantities in one enquiry; sourcing is confirmed against availability.",
    image: "/business/bulk_custom_sourcing.webp",
    imageAlt: "A selection of products being reviewed for a custom bulk order",
    icon: Search,
    items: ["Multiple categories in one request", "Product and brand selection", "Quantity-based sourcing", "Quotation coordination"],
  },
];

const audiences = [
  {
    title: "Schools",
    description:
      "Supporting schools with student stationery, customized school kits and classroom essentials.",
    icon: GraduationCap,
  },
  {
    title: "Colleges & Universities",
    description:
      "Providing stationery, academic supplies and bulk procurement solutions for students and departments.",
    icon: Building2,
  },
  {
    title: "Coaching Institutes",
    description:
      "Supplying writing materials, notebooks, examination stationery and learning essentials.",
    icon: ClipboardList,
  },
  {
    title: "Corporate Offices",
    description:
      "Helping offices manage their regular stationery and workplace supply requirements.",
    icon: Building2,
  },
  {
    title: "Small & Medium Businesses",
    description:
      "Helping growing teams source their everyday stationery and office essentials.",
    icon: ShoppingBasket,
  },
  {
    title: "Other Organizations",
    description:
      "Supporting organizations with customized product sourcing and consolidated stationery requirements.",
    icon: Boxes,
  },
];

const benefits = [
  {
    title: "Wide Product Selection",
    description: "Access stationery and office essentials across multiple categories and brands.",
    icon: Boxes,
  },
  {
    title: "Customized Solutions",
    description: "Product selection and school kits tailored to your organization's requirements.",
    icon: Sparkles,
  },
  {
    title: "Convenient Procurement",
    description: "Share your requirements in one place instead of coordinating multiple product searches.",
    icon: ShoppingBasket,
  },
  {
    title: "Competitive Quotations",
    description: "Receive quotations based on product specifications, quantities and sourcing availability.",
    icon: FileCheck2,
  },
  {
    title: "Multiple Brand Options",
    description: "Share preferred brands and product specifications for availability checks.",
    icon: ShieldCheck,
  },
  {
    title: "Simplified Requirement Management",
    description: "Get support with product selection, quotations and order coordination.",
    icon: Check,
  },
];

const capabilities = [
  "Multi-category product sourcing",
  "Customized stationery solutions",
  "School kit customization",
  "Bulk procurement coordination",
  "Product and brand selection",
  "Institutional quotation management",
  "Online product catalogue",
  "Dedicated business enquiry support",
];

const steps = [
  {
    number: "01",
    title: "Share Your Requirements",
    description: "Send us your stationery list, product requirements or bulk order details.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Product Selection & Sourcing",
    description: "We identify suitable products and check availability and pricing with sourcing partners.",
    icon: Search,
  },
  {
    number: "03",
    title: "Receive Your Quotation",
    description: "Get an item-wise quotation with product details, quantities and delivery terms.",
    icon: FileCheck2,
  },
  {
    number: "04",
    title: "Order Confirmation",
    description: "Review and approve the proposed products and quotation.",
    icon: Check,
  },
  {
    number: "05",
    title: "Procurement & Delivery",
    description: "We coordinate procurement and delivery according to the agreed order terms.",
    icon: PackageCheck,
  },
];

const kitSteps = [
  "School shares its stationery list",
  "GoPaper maps suitable products",
  "Institution reviews the proposed kit",
  "Approved kit becomes available for ordering",
];

const faqs = [
  {
    question: "Do you supply stationery to schools and colleges?",
    answer:
      "Yes. GoPaper offers stationery and educational supply solutions for schools, colleges and other educational institutions.",
  },
  {
    question: "Can you prepare customized school kits?",
    answer:
      "Yes. Institutions can share their stationery lists, and we can help select suitable products and prepare customized kit proposals.",
  },
  {
    question: "Do you accept bulk orders?",
    answer:
      "Yes. You can share your bulk requirements with us for product availability checks and customized quotations.",
  },
  {
    question: "Can we request specific brands?",
    answer:
      "Yes. You can mention your preferred brands and product specifications while submitting your requirements. Availability will be confirmed before quotation.",
  },
  {
    question: "Can GoPaper source a specific product?",
    answer:
      "Share the product name, brand or specifications in your enquiry. We will check suitable sourcing options based on availability and quantity.",
  },
  {
    question: "How are quotations prepared?",
    answer:
      "We review your product list and quantities, check availability and prepare an item-wise quotation with relevant order details.",
  },
  {
    question: "How does delivery work?",
    answer:
      "Delivery arrangements are discussed as part of the quotation and confirmed with you before an order is placed.",
  },
  {
    question: "Do you provide recurring office stationery supplies?",
    answer:
      "You can discuss your recurring stationery requirements with our team to explore suitable supply arrangements.",
  },
  {
    question: "How can we get a quotation?",
    answer:
      "Submit your requirements through the Business Enquiry form or contact our team directly. We will review your requirements and get back to you.",
  },
];

const sectionClass = "mx-auto max-w-6xl px-5 py-12 sm:px-8 sm:py-16 lg:py-20";
const eyebrowClass = "text-sm font-semibold uppercase tracking-[0.16em] text-teal-700";

export default function BusinessPage() {
  return (
    <div className="min-h-screen scroll-smooth bg-white text-slate-800">
      <BusinessHeader />

      <div id="top">
        <section className="overflow-hidden bg-slate-950">
          <div className="mx-auto grid max-w-7xl items-center sm:min-h-[590px] lg:grid-cols-[1.05fr_0.95fr]">
            <div className="order-2 px-5 pb-12 pt-8 sm:px-8 sm:py-20 lg:order-1 lg:py-24">
              <BusinessReveal variant="left">
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pink-300">
                Business &amp; institutional supplies
                </p>
              </BusinessReveal>
              <BusinessReveal className="mt-5 max-w-2xl" delay={0.12} variant="left">
                <h1 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl xl:text-6xl">
                  Your Trusted Partner for Stationery &amp; Institutional Supplies
                </h1>
              </BusinessReveal>
              <BusinessReveal className="mt-6 max-w-xl" delay={0.22} variant="left">
                <p className="text-lg font-medium leading-8 text-slate-200">
                  From customized school kits to everyday office essentials, GoPaper simplifies
                  stationery procurement for schools, colleges, businesses and organizations.
                </p>
              </BusinessReveal>
              <BusinessReveal className="mt-8" delay={0.32}>
                <div className="flex flex-wrap gap-3">
                <a
                  href="#business-enquiry"
                  className="rounded-md bg-pink-600 px-5 py-3 text-sm font-semibold text-white hover:bg-pink-700 hover:no-underline"
                >
                  Request a Quote
                </a>
                <a
                  href="#solutions"
                  className="inline-flex items-center gap-2 rounded-md border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10 hover:no-underline"
                >
                  Explore Our Solutions <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </a>
                <Link
                  href="/business/login"
                  className="rounded-md border border-teal-200/50 px-5 py-3 text-sm font-semibold text-teal-100 hover:bg-white/10 hover:no-underline"
                >
                  Business Customer Portal
                </Link>
                </div>
              </BusinessReveal>
              <BusinessReveal className="mt-8 sm:mt-10" delay={0.42}>
                <p className="border-l-2 border-pink-400 pl-4 text-sm font-medium tracking-wide text-slate-300">
                  One Platform. Multiple Categories. Simplified Procurement.
                </p>
              </BusinessReveal>
            </div>
            <BusinessReveal
              className="relative order-1 aspect-[4/3] w-full overflow-hidden sm:aspect-[1.65] lg:order-2 lg:aspect-auto lg:h-full lg:min-h-[330px]"
              variant="scale"
            >
              <Image
                src="/business/hero.webp"
                alt="Stationery and school supplies arranged for institutional procurement"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 48vw"
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/20 via-transparent to-slate-950/5" />
            </BusinessReveal>
          </div>
        </section>

        <section id="about" className={`${sectionClass} scroll-mt-24`}>
          <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <BusinessReveal className="relative hidden min-h-[300px] overflow-hidden rounded-xl bg-slate-100 sm:min-h-[400px] md:block" variant="scale">
              <Image
                src="/business/about.webp"
                alt="An organization team reviewing stationery requirements together"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </BusinessReveal>
            <BusinessReveal>
              <div>
                <p className={eyebrowClass}>About GoPaper</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                  Making Stationery Procurement Simple
                </h2>
                <div className="mt-6 space-y-4 leading-7 text-slate-600">
                  <p>
                    GoPaper helps educational institutions and businesses simplify their stationery
                    purchasing requirements through a combination of online product selection,
                    customized sourcing and bulk procurement solutions.
                  </p>
                  <p>
                    Whether you need stationery for students, customized school kits or regular office
                    supplies, we help you identify suitable products and coordinate procurement
                    through one convenient platform.
                  </p>
                  <p>
                    We bring together products from multiple brands and sourcing options, then work
                    with you to find a solution that fits your requirements.
                  </p>
                </div>
              </div>
            </BusinessReveal>
          </div>
        </section>

        <section id="solutions" className="scroll-mt-32 bg-slate-50 md:scroll-mt-24">
          <div className={sectionClass}>
            <BusinessReveal>
              <p className={eyebrowClass}>Institutional Product Categories</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                More of What Your Institution Needs
              </h2>
              <p className="mt-4 max-w-3xl leading-7 text-slate-600">
                Explore the categories you can include in a procurement enquiry. Product
                specifications, availability, pricing and delivery arrangements are reviewed for each
                requirement before a quotation is shared.
              </p>
            </BusinessReveal>
            <div className="mt-6 space-y-3 md:hidden">
              {solutions.map((solution, index) => (
                <BusinessReveal key={solution.title} delay={index * 0.035}>
                  <details className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-3 marker:hidden">
                    <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                      {solution.image ? (
                        <Image
                          src={solution.image}
                          alt=""
                          fill
                          sizes="56px"
                          className="object-cover"
                        />
                      ) : (
                        <solution.icon className="m-4 h-6 w-6 text-teal-800" aria-hidden="true" />
                      )}
                    </span>
                    <span className="flex-1 text-left text-sm font-semibold text-slate-900">
                      {solution.title}
                    </span>
                    <ChevronDown
                      className="h-5 w-5 shrink-0 text-slate-500 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t border-slate-100 px-4 pb-4 pt-3">
                    <p className="text-sm leading-6 text-slate-600">{solution.description}</p>
                    <ul className="mt-3 space-y-2 text-sm leading-5 text-slate-700">
                      {solution.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href="#business-enquiry"
                      className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:text-pink-700 hover:no-underline"
                    >
                      Ask about this category{" "}
                      <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                  </details>
                </BusinessReveal>
              ))}
            </div>
            <div className="mt-8 hidden gap-5 md:grid md:grid-cols-2 xl:grid-cols-3">
              {solutions.map((solution, index) => (
                <BusinessReveal key={solution.title} delay={index * 0.045}>
                <article
                  className="group h-full overflow-hidden rounded-xl border border-slate-200 bg-white hover:border-teal-700/40 hover:shadow-xl hover:shadow-slate-900/10"
                >
                  {solution.image ? (
                    <div className="relative h-48 overflow-hidden bg-slate-100">
                      <Image
                        src={solution.image}
                        alt={solution.imageAlt || ""}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                        className="object-cover"
                      />
                      <span className="absolute bottom-3 left-3 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white text-teal-800 shadow-sm">
                        <solution.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-48 items-center justify-center bg-gradient-to-br from-slate-100 to-teal-50">
                      <span className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-teal-800 shadow-sm">
                        <solution.icon className="h-8 w-8" aria-hidden="true" />
                      </span>
                    </div>
                  )}
                  <div className="p-5">
                    <h3 className="text-lg font-semibold text-slate-900">{solution.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{solution.description}</p>
                    <ul className="mt-4 space-y-2 text-sm leading-5 text-slate-700">
                      {solution.items.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <a
                      href="#business-enquiry"
                      className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-teal-800 hover:text-pink-700 hover:no-underline"
                    >
                      Learn more <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </div>
                </article>
                </BusinessReveal>
              ))}
            </div>
          </div>
        </section>

        <section id="industries" className={`${sectionClass} scroll-mt-32 md:scroll-mt-24`}>
          <BusinessReveal>
          <p className={eyebrowClass}>Who We Serve</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            Stationery Solutions Across Different Sectors
          </h2>
          </BusinessReveal>
          <div className="mt-6 space-y-2 md:hidden">
            {audiences.map((audience, index) => (
              <BusinessReveal key={audience.title} delay={index * 0.06}>
              <details className="group rounded-xl border border-slate-200 bg-white">
                <summary className="flex cursor-pointer list-none items-center gap-3 p-4 marker:hidden">
                  <audience.icon className="h-5 w-5 shrink-0 text-teal-800" aria-hidden="true" />
                  <span className="flex-1 text-sm font-semibold text-slate-900">
                    {audience.title}
                  </span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-slate-500 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="border-t border-slate-100 px-4 pb-4 pt-3 text-sm leading-6 text-slate-600">
                  {audience.description}
                </p>
              </details>
              </BusinessReveal>
            ))}
          </div>
          <div className="mt-8 hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
            {audiences.map((audience, index) => (
              <BusinessReveal key={audience.title} delay={index * 0.07}>
              <article
                className="h-full rounded-lg border border-slate-200 bg-white p-5 hover:border-teal-700/40 hover:shadow-lg"
              >
                <audience.icon className="h-6 w-6 text-teal-800" aria-hidden="true" />
                <h3 className="mt-4 font-semibold text-slate-900">{audience.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{audience.description}</p>
              </article>
              </BusinessReveal>
            ))}
          </div>
        </section>

        <section className="bg-slate-50">
          <div className={sectionClass}>
            <BusinessReveal className="md:hidden">
              <details className="group rounded-xl border border-slate-200 bg-white p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 marker:hidden">
                  <span>
                    <span className={`${eyebrowClass} block`}>Our Capabilities &amp; Why GoPaper</span>
                    <span className="mt-2 block text-lg font-bold text-slate-950">
                      More Than Just Stationery Supply
                    </span>
                  </span>
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-slate-500 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="mt-5 border-t border-slate-100 pt-4">
                  <p className="leading-7 text-slate-600">
                    Flexible sourcing, product selection and coordination to support different
                    institutional requirements.
                  </p>
                  <ul className="mt-5 grid gap-3">
                    {capabilities.map((capability) => (
                      <li
                        key={capability}
                        className="flex items-start gap-2 text-sm leading-6 text-slate-700"
                      >
                        <Check className="mt-1 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                        {capability}
                      </li>
                    ))}
                  </ul>
                  <h3 className="mt-7 text-lg font-bold text-slate-950">
                    One Partner. Multiple Stationery Requirements.
                  </h3>
                  <div className="mt-4 grid gap-4">
                    {benefits.map((benefit) => (
                      <article key={benefit.title} className="flex items-start gap-3">
                        <benefit.icon
                          className="mt-0.5 h-5 w-5 shrink-0 text-teal-800"
                          aria-hidden="true"
                        />
                        <div>
                          <h4 className="text-sm font-semibold text-slate-900">{benefit.title}</h4>
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            {benefit.description}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              </details>
            </BusinessReveal>
            <div className="hidden gap-12 md:grid lg:grid-cols-2">
              <BusinessReveal>
                <div>
                  <p className={eyebrowClass}>Our Capabilities</p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                    More Than Just Stationery Supply
                  </h2>
                  <p className="mt-4 max-w-xl leading-7 text-slate-600">
                    Flexible sourcing, product selection and coordination to support different
                    institutional requirements.
                  </p>
                  <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                    {capabilities.map((capability) => (
                      <li key={capability} className="flex items-start gap-2 text-sm leading-6 text-slate-700">
                        <Check className="mt-1 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
                        {capability}
                      </li>
                    ))}
                  </ul>
                </div>
              </BusinessReveal>
              <BusinessReveal variant="scale">
                <div className="rounded-xl bg-slate-950 p-7 text-white sm:p-9">
                  <p className="text-sm font-semibold uppercase tracking-[0.16em] text-pink-300">
                    Why Choose GoPaper?
                  </p>
                  <h2 className="mt-3 text-2xl font-bold tracking-tight">
                    One Partner. Multiple Stationery Requirements.
                  </h2>
                  <div className="mt-7 grid gap-6 sm:grid-cols-2">
                    {benefits.map((benefit) => (
                      <article key={benefit.title}>
                        <benefit.icon className="h-5 w-5 text-pink-300" aria-hidden="true" />
                        <h3 className="mt-3 font-semibold text-white">{benefit.title}</h3>
                        <p className="mt-1.5 text-sm leading-6 text-slate-300">{benefit.description}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </BusinessReveal>
            </div>
          </div>
        </section>

        <section id="school-kits" className={`${sectionClass} scroll-mt-32 md:scroll-mt-24`}>
          <BusinessReveal className="overflow-hidden rounded-2xl bg-pink-50" variant="scale">
            <div className="grid items-center lg:grid-cols-[1.05fr_0.95fr]">
              <div className="p-6 sm:p-10 lg:p-12">
                <p className={eyebrowClass}>Customized School Kits</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
                  Customized School Kits, Made Around Your Requirements
                </h2>
                <p className="mt-5 leading-7 text-slate-600">
                  Every institution has different stationery requirements. GoPaper helps schools
                  simplify the process of preparing student stationery kits according to their
                  prescribed lists.
                </p>
                <p className="mt-3 leading-7 text-slate-600">
                  Share your class-wise stationery requirements, let us help select suitable
                  products, and receive a customized kit proposal for your institution.
                </p>
                <ol className="mt-6 space-y-3">
                  {kitSteps.map((step, index) => (
                    <li key={step} className="flex items-center gap-3 text-sm font-medium text-slate-700">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-teal-800 ring-1 ring-pink-200">
                        {index + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
                <a
                  href="#business-enquiry"
                  className="mt-7 inline-flex rounded-md bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 hover:no-underline"
                >
                  Create Your School Kit
                </a>
              </div>
              <div className="relative min-h-[180px] self-stretch sm:min-h-[260px] lg:min-h-[520px]">
                <Image
                  src="/business/school-kit.webp"
                  alt="School stationery for a customized student kit"
                  fill
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover"
                />
              </div>
            </div>
          </BusinessReveal>
        </section>

        <section id="how-it-works" className={`${sectionClass} scroll-mt-32 md:scroll-mt-24`}>
          <BusinessReveal>
            <p className={eyebrowClass}>How It Works</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              A Simple and Transparent Procurement Process
            </h2>
          </BusinessReveal>
          <ol className="mt-6 space-y-2 md:hidden">
            {steps.map((step, index) => (
              <BusinessReveal key={step.number} delay={index * 0.07}>
              <li>
                <details className="group rounded-xl border border-slate-200 bg-white">
                  <summary className="flex cursor-pointer list-none items-center gap-3 p-4 marker:hidden">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-800 text-xs font-bold text-white">
                      {step.number}
                    </span>
                    <span className="flex-1 text-sm font-semibold text-slate-900">
                      {step.title}
                    </span>
                    <ChevronDown
                      className="h-5 w-5 shrink-0 text-slate-500 group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="border-t border-slate-100 px-4 pb-4 pt-3 text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </details>
              </li>
              </BusinessReveal>
            ))}
          </ol>
          <ol className="relative mt-10 hidden gap-8 md:grid md:grid-cols-2 lg:grid-cols-5 lg:gap-5">
            {steps.map((step, index) => (
              <BusinessReveal key={step.number} delay={index * 0.08}>
              <li className="relative">
                {index < steps.length - 1 && (
                  <span
                    className="absolute left-5 top-11 hidden h-px w-[calc(100%-1rem)] bg-slate-200 lg:block"
                    aria-hidden="true"
                  />
                )}
                <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-teal-800 text-white ring-8 ring-white">
                  <step.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <p className="mt-5 text-xs font-bold tracking-widest text-teal-800">
                  STEP {step.number}
                </p>
                <h3 className="mt-2 font-semibold text-slate-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.description}</p>
              </li>
              </BusinessReveal>
            ))}
          </ol>
        </section>

        <section id="business-enquiry" className="scroll-mt-32 bg-teal-950 text-white md:scroll-mt-20">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-2">
            <BusinessReveal variant="left">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-200">
                  Business Enquiry
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight">
                  Let&apos;s Discuss Your Requirements!
                </h2>
                <p className="mt-5 leading-7 text-teal-100">
                  Whether you are planning the next academic year&apos;s school kits, purchasing
                  office stationery or sourcing products in bulk, GoPaper is ready to understand your
                  requirements.
                </p>
                <p className="mt-4 leading-7 text-teal-100">
                  Share your product list with us and let us work on a suitable procurement solution.
                  You can also contact our team for product enquiries and institutional requirements.
                </p>
              </div>
            </BusinessReveal>
            <BusinessReveal variant="scale">
              <BusinessEnquiryForm
                title="Send Us Your Requirement"
                subtitle="Fill in your details and our team will get back to you."
              />
            </BusinessReveal>
          </div>
        </section>

        <section className="hidden bg-pink-50 md:block">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-5 py-12 sm:px-8 md:flex-row md:items-center">
            <div className="max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-800">
                Ready to get started?
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Let&apos;s Make Stationery Procurement Easier.
              </h2>
              <p className="mt-3 leading-7 text-slate-600">
                Whether you are managing a school, college or office, GoPaper is ready to understand
                your stationery requirements.
              </p>
            </div>
            <a
              href="#business-enquiry"
              className="inline-flex shrink-0 rounded-md bg-teal-800 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-900 hover:no-underline"
            >
              Request a Business Quote
            </a>
          </div>
        </section>

        <section id="faqs" className={`${sectionClass} scroll-mt-24`}>
          <BusinessReveal>
            <p className={eyebrowClass}>Frequently Asked Questions</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              Frequently Asked Questions
            </h2>
          </BusinessReveal>
          <div className="mt-7 divide-y divide-slate-200 border-y border-slate-200">
            {faqs.map((faq, index) => (
              <BusinessReveal key={faq.question} delay={index * 0.04}>
              <details className="group py-5">
                <summary className="cursor-pointer list-none pr-6 font-semibold text-slate-900 marker:hidden">
                  {faq.question}
                </summary>
                <p className="mt-3 max-w-4xl text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
              </BusinessReveal>
            ))}
          </div>
        </section>
      </div>

      <footer className="bg-slate-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <a href="#top" className="font-extrabold tracking-[0.12em] text-white hover:no-underline">
              Go<span className="text-pink-400">Paper</span>
            </a>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-400">
              Your trusted partner for stationery and institutional supplies. We help organizations
              simplify product selection, sourcing and bulk procurement.
            </p>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Business</h2>
            <div className="mt-3 flex flex-col items-start gap-2 text-sm">
              <a className="text-slate-400 hover:text-white hover:no-underline" href="#about">About GoPaper</a>
              <a className="text-slate-400 hover:text-white hover:no-underline" href="#solutions">Our solutions</a>
              <a className="text-slate-400 hover:text-white hover:no-underline" href="#school-kits">School kits</a>
              <a className="text-slate-400 hover:text-white hover:no-underline" href="#solutions">Office supplies</a>
              <a className="text-slate-400 hover:text-white hover:no-underline" href="#how-it-works">How it works</a>
              <a className="text-slate-400 hover:text-white hover:no-underline" href="#business-enquiry">Contact us</a>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">More from GoPaper</h2>
            <div className="mt-3 flex flex-col items-start gap-2 text-sm">
              <Link className="text-slate-400 hover:text-white hover:no-underline" href="/">Retail store</Link>
              <Link className="text-slate-400 hover:text-white hover:no-underline" href="/legal/privacy-policy">Privacy policy</Link>
              <Link className="text-slate-400 hover:text-white hover:no-underline" href="/legal/terms-and-conditions">Terms &amp; conditions</Link>
            </div>
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white">Have a requirement?</h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Tell us what your organization needs and request a quotation.
            </p>
            <a
              href="#business-enquiry"
              className="mt-3 inline-block text-sm font-semibold text-teal-300 hover:text-white hover:no-underline"
            >
              Request a Business Quote
            </a>
          </div>
        </div>
        <div className="border-t border-slate-800">
          <p className="mx-auto max-w-7xl px-5 py-4 text-xs text-slate-500 sm:px-8">
            © {new Date().getFullYear()} GOPAPER. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
