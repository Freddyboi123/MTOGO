import { Link } from 'react-router-dom';
import SiteHeader from '../../components/SiteHeader';
import SiteFooter from '../../components/SiteFooter';
import cx from '../../utils/cx';
import ui from '../../styles/shared.module.css';
import styles from './FAQ.module.css';
import FaqHero from './Components/FaqHero';
import FaqItem from './Components/FaqItem';
import useTexts from '../../language/useTexts';

// Just created some basic FAQs and made it generic, so we can add more in the future.
const FAQs = {
  da: {
    title: 'Har du brug for hjælp?',
    lead: 'Få svar på dine spørgsmål her:',
    items: [
      {
        question: 'Hvordan bestiller jeg?',
        answer:
          'Du vælger restauranten og maden du ønsker at bestille. Derefter indtaster du din leveringsadresse. Herefter betaler du og afventer levering af din mad.'
      },
      {
        question: 'Jeg er sur over min mad',
        answer: (
          <div>
            Too bad, maden er lavet med kærlighed. Men hvis du insistere på, at maden ikke lever op til
            dine forventninger kan du skrive en mail under <Link to="/" className={styles.link}>kontakt</Link>.
          </div>
        )
      },
      {
        question: 'Hvor lang tid tager en levering?',
        answer:
          'Det afhænger af trafik og travlhed på restauranten. Men du vil modtage et estimat for leveringstid beregnet ud fra hvor lang tid det tager at tilberede din mad, samt levering.'
      }
    ]
  },
  en: {
    title: 'Do you need help?',
    lead: 'Get answers to your questions here:',
    items: [
      {
        question: 'How do I order?',
        answer:
          'You choose the restaurant and the food you want to order. Then you enter your delivery address. After that you pay and wait for your food to be delivered.'
      },
      {
        question: 'I am unhappy with my food',
        answer: (
          <div>
            Too bad, the food is made with love. But if you insist that the food does not live up to
            your expectations, you can send an email under <Link to="/" className={styles.link}>contact</Link>.
          </div>
        )
      },
      {
        question: 'How long does a delivery take?',
        answer:
          'It depends on the traffic and how busy the restaurant is. But you will get an estimated delivery time based on how long it takes to prepare your food and deliver it.'
      }
    ]
  }
};

export default function FAQ() {
  const texts = useTexts(FAQs);

  return (
    <>
      <SiteHeader />

      <FaqHero title={texts.title} lead={texts.lead} />

      <section className={cx(ui.page, styles.list)}>
        {texts.items.map((faq) => (
          <FaqItem key={faq.question} question={faq.question} answer={faq.answer} />
        ))}
      </section>

      <SiteFooter variant="slim" />
    </>
  );
}
