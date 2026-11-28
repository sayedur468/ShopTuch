
import { Link, useParams } from "react-router-dom";
import "./InfoPage.css";

type PageContent = {
  eyebrow: string;
  title: string;
  intro: string;
  sections: { title: string; text: string }[];
};

const pages: Record<string, PageContent> = {
  about: {
    eyebrow: "OUR STORY",
    title: "A more considered way to shop.",
    intro: "ShopTuch brings together fashion and everyday essentials with a focus on style, quality and thoughtful details.",
    sections: [
      { title: "Our approach", text: "We believe great style is about choosing pieces that feel right, look beautiful and fit naturally into everyday life." },
      { title: "Our collections", text: "Explore fashion and essentials across men's, women's and baby collections, alongside bags, shoes and accessories." },
      { title: "Our promise", text: "We aim to make discovering and shopping for your next favourite pieces simple and enjoyable." }
    ]
  },
  contact: {
    eyebrow: "WE ARE HERE TO HELP",
    title: "Get in touch.",
    intro: "Have a question about a product, an order or your shopping experience? We'd love to hear from you.",
    sections: [
      { title: "Email", text: "Send your enquiry to hello@shoptuch.com." },
      { title: "Order enquiries", text: "Please include your order number when contacting us about an existing order." },
      { title: "Product enquiries", text: "For product questions, include the product name or link so we can help you more easily." }
    ]
  },
  faq: {
    eyebrow: "HELP CENTRE",
    title: "Frequently asked questions.",
    intro: "Find answers to common questions about shopping with ShopTuch.",
    sections: [
      { title: "How can I place an order?", text: "Browse the collections, choose your preferred product and add it to your shopping bag. Continue to checkout to submit your order." },
      { title: "How can I view my orders?", text: "Sign in to your ShopTuch account and visit your account or order history page." },
      { title: "How can I contact ShopTuch?", text: "Email hello@shoptuch.com with your question." },
      { title: "Can I return or exchange an item?", text: "Please contact us before sending an item back so we can guide you through the applicable process." },
      { title: "How do I choose the right size?", text: "Check the product details and size information where available. Contact us if you need help." }
    ]
  },
  "size-guide": {
    eyebrow: "FIND YOUR FIT",
    title: "The right fit matters.",
    intro: "Use the size information shown on each product page as your primary guide.",
    sections: [
      { title: "Measure carefully", text: "Use a flexible measuring tape and measure over light clothing. Keep the tape comfortably close without pulling tight." },
      { title: "Between sizes?", text: "If your measurements fall between sizes, review the product fit description before choosing." },
      { title: "Need help?", text: "Contact hello@shoptuch.com with the product name and your measurements for assistance." }
    ]
  },
  "track-order": {
    eyebrow: "YOUR SHOPPING JOURNEY",
    title: "Track your order.",
    intro: "Want to check on an order? Start by signing in to your ShopTuch account.",
    sections: [
      { title: "Step 1 — Sign in", text: "Open your account using the email address associated with your order." },
      { title: "Step 2 — Order history", text: "Visit your order history to review the order details and any available status updates." },
      { title: "Need assistance?", text: "If you cannot find your order or need delivery assistance, contact hello@shoptuch.com with your order number." }
    ]
  },
  shipping: {
    eyebrow: "DELIVERY INFORMATION",
    title: "Shipping & delivery.",
    intro: "We want your ShopTuch shopping experience to be clear from checkout to delivery.",
    sections: [
      { title: "Delivery details", text: "Available delivery methods, charges and estimated delivery information should be reviewed at checkout before placing your order." },
      { title: "Delivery address", text: "Please check that your shipping address and contact details are correct before submitting your order." },
      { title: "Delivery assistance", text: "For questions about an existing shipment, contact us with your order number." }
    ]
  },
  returns: {
    eyebrow: "SHOP WITH CONFIDENCE",
    title: "Returns & refunds.",
    intro: "If something isn't right with your order, please contact our team before returning an item.",
    sections: [
      { title: "Contact us first", text: "Email hello@shoptuch.com with your order number and details of the issue." },
      { title: "Item condition", text: "Please keep the item, packaging and any included tags in their original condition while awaiting instructions." },
      { title: "Refund enquiries", text: "Refund eligibility and processing details will be confirmed by our team after reviewing your request." }
    ]
  },
  exchange: {
    eyebrow: "A BETTER FIT",
    title: "Exchange policy.",
    intro: "Need a different size or item? Contact us so we can review the available options.",
    sections: [
      { title: "Request an exchange", text: "Email hello@shoptuch.com with your order number and the item you would like to exchange." },
      { title: "Availability", text: "Exchange options depend on product availability and the condition of the item." },
      { title: "Before sending", text: "Please wait for our team's instructions before sending an item back." }
    ]
  },
  privacy: {
    eyebrow: "YOUR INFORMATION",
    title: "Privacy policy.",
    intro: "We respect your privacy and aim to handle your information responsibly.",
    sections: [
      { title: "Information you provide", text: "Information such as your name, email, contact details, shipping address and order information may be used to process your shopping activity." },
      { title: "How information is used", text: "Your information may be used to manage orders, provide customer support, maintain account services and improve the shopping experience." },
      { title: "Questions", text: "For privacy-related questions, contact hello@shoptuch.com." }
    ]
  },
  terms: {
    eyebrow: "PLEASE READ",
    title: "Terms & conditions.",
    intro: "These terms describe general conditions for using the ShopTuch website.",
    sections: [
      { title: "Website use", text: "Please use this website lawfully and provide accurate information when creating an account or placing an order." },
      { title: "Product information", text: "Product images, descriptions and availability are provided for shopping guidance. Details may be updated when necessary." },
      { title: "Orders", text: "An order request is subject to product availability and confirmation. Review your order details carefully before checkout." },
      { title: "Contact", text: "If you have questions about these terms, contact hello@shoptuch.com." }
    ]
  },
  payment: {
    eyebrow: "CHECKOUT INFORMATION",
    title: "Payment policy.",
    intro: "Available payment methods are displayed during checkout.",
    sections: [
      { title: "Payment methods", text: "Please select from the payment options presented at checkout. Available methods may depend on your location." },
      { title: "Cash on delivery", text: "If cash on delivery is offered for your order, the relevant details will be shown during checkout." },
      { title: "Payment questions", text: "For help with a payment or order, contact hello@shoptuch.com and include your order number." }
    ]
  }
};

const titles: Record<string, string> = {
  about: "About Us",
  contact: "Contact Us",
  faq: "FAQ",
  "size-guide": "Size Guide",
  "track-order": "Track Order",
  shipping: "Shipping & Delivery",
  returns: "Returns & Refunds",
  exchange: "Exchange Policy",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  payment: "Payment Policy"
};

export default function InfoPage() {
  const { slug = "" } = useParams();
  const page = pages[slug];

  if (!page) {
    return (
      <main className="info-page">
        <div className="info-inner">
          <p className="info-eyebrow">SHOPТUCH</p>
          <h1>Page not found.</h1>
          <Link className="info-back" to="/">Return home</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="info-page">
      <div className="info-hero">
        <p className="info-eyebrow">{page.eyebrow}</p>
        <h1>{page.title}</h1>
        <p className="info-intro">{page.intro}</p>
      </div>

      <div className="info-inner">
        <div className="info-sections">
          {page.sections.map((section, index) => (
            <section className="info-section" key={section.title}>
              <span className="info-number">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h2>{section.title}</h2>
                <p>{section.text}</p>
              </div>
            </section>
          ))}
        </div>

        {slug === "faq" && (
          <div className="info-contact">
            Still have questions? <Link to="/contact">Contact our team</Link>.
          </div>
        )}

        {slug === "track-order" && (
          <div className="info-contact">
            <Link to="/login">Sign in to your account</Link>
            {" · "}
            <Link to="/account">View your account</Link>
          </div>
        )}

        <div className="info-bottom">
          <span>NEED MORE ASSISTANCE?</span>
          <h2>We're happy to help.</h2>
          <a href="mailto:hello@shoptuch.com">hello@shoptuch.com</a>
          <Link className="info-back" to="/shop">Continue shopping ↗</Link>
        </div>
      </div>
    </main>
  );
}
