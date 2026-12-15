import { Link, Navigate, useLocation } from "react-router-dom";
import { arrivalLine } from "../data/delivery";
import { t, tx } from "../i18n";

const WHATSAPP = "https://wa.me/966566786181";
const PHONE = "+966 56 678 6181";

const PAGES = {
  about: {
    title: ["Our story", "قصتنا"],
    sections: [
      {
        paragraphs: [
          [
            "NexuvoSaudi is a Saudi store. We sell a keychain power bank in 2000 and 4000 mAh, with Lightning and USB-C cables built in.",
            "NexuvoSaudi متجر سعودي. نبيع باور بانك ميدالية بسعة 2000 و4000mAh، فيه كيبل Lightning وكيبل USB-C مدمجين، ويتعلق في مفاتيحك.",
          ],
          [
            "We started it because phones die when you are out, and a big power bank stays at home. This one stays on your keys.",
            "سويناه لأن الجوال يطفئ وأنت برا، والشاحن الكبير يبقى في البيت. هذا يبقى مع مفاتيحك.",
          ],
          [
            "We ship to every region in Saudi Arabia. Pay online with Tuwaiq Pay, or pay the courier when it arrives.",
            "نوصّل لكل مناطق السعودية. تدفع إلكترونياً عن طريق طويق باي، أو عند الاستلام للمندوب.",
          ],
          [
            "Questions or an order issue? Message us on WhatsApp.",
            "سؤال أو مشكلة في طلب؟ راسلنا واتساب.",
          ],
        ],
      },
    ],
    whatsapp: true,
  },
  "shipping-info": {
    title: ["Shipping", "الشحن والتوصيل"],
    sections: [
      {
        paragraphs: [
          [
            "We deliver to every region in Saudi Arabia. Delivery usually takes 2 to 4 days.",
            "نوصّل لكل مناطق السعودية. التوصيل عادة من يومين إلى 4 أيام.",
          ],
          [
            "Online payment: free delivery everywhere in Saudi Arabia. Cash on delivery: 17 SAR delivery.",
            "الدفع الإلكتروني: توصيل مجاني لكل السعودية. الدفع عند الاستلام: توصيل 17 ر.س.",
          ],
        ],
      },
    ],
    arrival: true,
  },
  "returns-policy": {
    title: ["Returns & exchange", "الاسترجاع والاستبدال"],
    sections: [
      {
        heading: ["Cancelling an order", "إلغاء الطلب"],
        paragraphs: [
          [
            "You can cancel from your order page while it is \"Placed\" or \"Preparing\", before it ships.",
            "تقدر تلغي طلبك من صفحة الطلب وهو \"تم الطلب\" أو \"قيد التجهيز\"، يعني قبل ما ينشحن.",
          ],
          [
            "If you paid online, we send the amount back to you. Cash on delivery orders have nothing to refund.",
            "لو دفعت إلكترونياً، نرجّع لك المبلغ. ولو اخترت الدفع عند الاستلام، ما فيه مبلغ يرجع لأنك ما دفعت.",
          ],
          [
            "Once the order has shipped it cannot be cancelled.",
            "بعد ما ينشحن الطلب، ما يمكن إلغاؤه.",
          ],
        ],
      },
      {
        heading: ["Refunds", "استرداد المبلغ"],
        paragraphs: [
          [
            "Online payment: the amount goes back to the same card you paid with. When it shows in your account depends on your bank.",
            "الدفع الإلكتروني: يرجع المبلغ لنفس البطاقة اللي دفعت فيها. ووقت ظهوره في حسابك يعتمد على البنك.",
          ],
          [
            "Cash on delivery: we refund by bank transfer. Send us your IBAN on WhatsApp.",
            "الدفع عند الاستلام: نرجّع المبلغ بتحويل بنكي. أرسل لنا رقم الآيبان على الواتساب.",
          ],
        ],
      },
      {
        heading: ["Window", "المدة"],
        paragraphs: [
          [
            "You have 3 days from delivery to report a defect or damage.",
            "عندك 3 أيام من استلام الطلب عشان تبلغ عن عيب أو تلف.",
          ],
        ],
      },
      {
        heading: ["We replace when", "نستبدل إذا"],
        paragraphs: [
          [
            "It does not turn on, does not charge, or arrived damaged.",
            "ما يشتغل، ما يشحن، أو وصل تالفاً.",
          ],
        ],
      },
      {
        heading: ["We do not accept", "ما نقبل"],
        paragraphs: [
          [
            "Change of mind, or a product that works as expected.",
            "تغيّر الرأي، أو منتج يشتغل بشكل سليم.",
          ],
        ],
      },
      {
        heading: ["How", "كيف"],
        paragraphs: [
          [
            "Message us on WhatsApp with your order number and a short photo or video of the issue. We replace the faulty piece.",
            "راسلنا واتساب برقم الطلب وصورة أو فيديو قصير للمشكلة. نستبدل القطعة المعيبة.",
          ],
        ],
      },
    ],
    whatsapp: true,
  },
  terms: {
    title: ["Terms & conditions", "الشروط والأحكام"],
    sections: [
      {
        heading: ["Orders", "الطلبات"],
        paragraphs: [
          [
            "By placing an order you agree to these terms and our returns policy.",
            "بإنشاء الطلب توافق على هالشروط وسياسة الاسترجاع عندنا.",
          ],
          [
            "Pay online with Tuwaiq Pay (Visa, mada, Mastercard) with a 1.45 SAR service fee and free delivery, or pay the courier on delivery with 17 SAR delivery.",
            "طرق الدفع: دفع إلكتروني عن طريق طويق باي (فيزا، مدى، ماستركارد) برسوم خدمة 1.45 ر.س وتوصيل مجاني، أو دفع عند الاستلام للمندوب وتوصيل 17 ر.س.",
          ],
        ],
      },
      {
        heading: ["Shipping", "الشحن"],
        paragraphs: [
          [
            "We ship to every region in Saudi Arabia in about 2 to 4 days. Online payment: free delivery. Cash on delivery: 17 SAR.",
            "نوصّل لكل مناطق السعودية خلال 2 إلى 4 أيام تقريباً. الدفع الإلكتروني: توصيل مجاني. الدفع عند الاستلام: 17 ر.س.",
          ],
        ],
      },
      {
        heading: ["Cancelling an order", "إلغاء الطلب"],
        paragraphs: [
          [
            "You can cancel from your order page while it is \"Placed\" or \"Preparing\", before it ships.",
            "تقدر تلغي طلبك من صفحة الطلب وهو \"تم الطلب\" أو \"قيد التجهيز\"، يعني قبل ما ينشحن.",
          ],
          [
            "If you paid online, we send the amount back to you. Cash on delivery orders have nothing to refund.",
            "لو دفعت إلكترونياً، نرجّع لك المبلغ. ولو اخترت الدفع عند الاستلام، ما فيه مبلغ يرجع لأنك ما دفعت.",
          ],
          [
            "Once the order has shipped it cannot be cancelled.",
            "بعد ما ينشحن الطلب، ما يمكن إلغاؤه.",
          ],
        ],
      },
      {
        heading: ["Refunds", "استرداد المبلغ"],
        paragraphs: [
          [
            "Online payment: the amount goes back to the same card you paid with. When it shows in your account depends on your bank.",
            "الدفع الإلكتروني: يرجع المبلغ لنفس البطاقة اللي دفعت فيها. ووقت ظهوره في حسابك يعتمد على البنك.",
          ],
          [
            "Cash on delivery: we refund by bank transfer. Send us your IBAN on WhatsApp.",
            "الدفع عند الاستلام: نرجّع المبلغ بتحويل بنكي. أرسل لنا رقم الآيبان على الواتساب.",
          ],
        ],
      },
      {
        heading: ["Product use", "استخدام المنتج"],
        paragraphs: [
          [
            "This is a keychain power bank. Follow normal battery care. Do not open, crush, or expose it to water or extreme heat.",
            "هذا باور بانك ميدالية. اعتنِ بالبطارية بشكل طبيعي. لا تفتحه ولا تكسّره ولا تعرضه للماء أو الحر الشديد.",
          ],
        ],
      },
      {
        heading: ["Returns", "الاسترجاع"],
        paragraphs: [
          [
            "Manufacturing defects only, within 3 days of delivery. Details are on the returns page.",
            "عيوب التصنيع فقط، خلال 3 أيام من الاستلام. التفاصيل في صفحة الاسترجاع.",
          ],
        ],
      },
      {
        heading: ["Contact", "التواصل"],
        paragraphs: [
          [
            "Questions about an order? WhatsApp us. We reply as soon as we can.",
            "سؤال عن طلب؟ راسلنا واتساب. نرد بأقرب وقت.",
          ],
        ],
      },
    ],
    whatsapp: true,
  },
  privacy: {
    title: ["Privacy", "سياسة الخصوصية"],
    sections: [
      {
        paragraphs: [
          [
            "We use your name, phone, and address only to fulfill your order. We do not sell your data.",
            "نستخدم اسمك وجوالك وعنوانك فقط لتوصيل طلبك. ما نبيع بياناتك.",
          ],
        ],
      },
    ],
  },
  licenses: {
    title: ["Licenses & verification", "التراخيص والتوثيق"],
    sections: [
      {
        heading: ["Verified store", "متجر موثق"],
        paragraphs: [
          [
            "NexuvoSaudi is verified for e-commerce through the Saudi Business Center. The official seal on this site opens the verification details.",
            "NexuvoSaudi متجر موثق للتجارة الإلكترونية عبر المركز السعودي للأعمال. الختم الرسمي في الموقع يفتح تفاصيل التوثيق.",
          ],
        ],
      },
      {
        heading: ["E-commerce authentication", "توثيق التجارة الإلكترونية"],
        paragraphs: [
          [
            "Authentication number: 0000343779. Valid until 09/11/2027.",
            "رقم التوثيق: 0000343779. ساري حتى 09/11/2027.",
          ],
        ],
        docs: [
          {
            href: "/certificates/ecommerce-auth.pdf",
            label: ["View certificate", "عرض الشهادة"],
          },
        ],
      },
      {
        heading: ["Freelance document", "وثيقة العمل الحر"],
        paragraphs: [
          [
            "Document number: FL-285295155. Valid until 09/11/2027.",
            "رقم الوثيقة: FL-285295155. سارية حتى 09/11/2027.",
          ],
        ],
        docs: [
          {
            href: "/certificates/freelance.pdf",
            label: ["View document", "عرض الوثيقة"],
          },
        ],
      },
    ],
  },
};

export function InfoPage() {
  const slug = useLocation().pathname.replace(/^\//, "");
  const page = PAGES[slug];

  if (!page) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <Link className="text-button" to="/">
        {t("← Back to store")}
      </Link>
      <h2 className="page-heading">{tx(page.title[0], page.title[1])}</h2>
      <div className="info-copy">
        {page.sections.map((section, index) => (
          <section className="info-section" key={section.heading?.[0] || index}>
            {section.heading ? <h3>{tx(section.heading[0], section.heading[1])}</h3> : null}
            {section.paragraphs.map(([en, ar]) => (
              <p key={en}>{tx(en, ar)}</p>
            ))}
            {section.docs?.length ? (
              <div className="license-docs">
                {section.docs.map((doc) => (
                  <a key={doc.href} className="license-doc-link" href={doc.href} target="_blank" rel="noreferrer">
                    {tx(doc.label[0], doc.label[1])}
                  </a>
                ))}
              </div>
            ) : null}
          </section>
        ))}
        {page.arrival ? <p className="arrival-line">{arrivalLine()}</p> : null}
        {page.whatsapp ? (
          <p>
            <a className="primary" href={WHATSAPP} target="_blank" rel="noreferrer">
              {tx("WhatsApp us", "تواصل واتساب")}
            </a>
            <span className="info-phone" dir="ltr">
              {PHONE}
            </span>
          </p>
        ) : null}
      </div>
    </>
  );
}
