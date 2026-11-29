import cx from '../../../utils/cx';
import ui from '../../../styles/shared.module.css';
import styles from '../Landing.module.css';
import useTexts from '../../../language/useTexts';

const howItWorks = {
  da: [
    {
      number: '01',
      title: 'Find dit næste måltid',
      body: 'Indtast din adresse, og udforsk de bedste køkkener i nærheden.'
    },
    {
      number: '02',
      title: 'Vælg dine favoritter',
      body: 'Sammensæt din bestilling. Vi giver dine ønsker videre til køkkenet.'
    },
    {
      number: '03',
      title: 'Nyd den gode smag',
      body: 'Få maden leveret til døren, eller hent den selv på vejen.'
    }
  ],
  en: [
    {
      number: '01',
      title: 'Find your next meal',
      body: 'Enter your address, and explore the best kitchens nearby.'
    },
    {
      number: '02',
      title: 'Choose your favourites',
      body: 'Put your order together. We pass your wishes on to the kitchen.'
    },
    {
      number: '03',
      title: 'Enjoy the good taste',
      body: 'Get the food delivered to your door, or pick it up on the way.'
    }
  ]
};

const landingTexts = {
  da: {
    howItWorks: {
      title: 'Fra køkken til spisebord. Helt enkelt.'
    }
  },
  en: {
    howItWorks: {
      title: 'From kitchen to table. Simple as that.'
    }
  }
};

export default function HowItWorks() {
  const steps = useTexts(howItWorks);
  const texts = useTexts(landingTexts).howItWorks;

  return (
    <section className={cx(ui.page, styles.section)} id="saadan-fungerer-det">
      <h2 className={cx(ui.display, styles.sectionTitle)}>
        {texts.title}
      </h2>
      <div className={styles.steps}>
        {steps.map((step) => (
          <div className={styles.step} key={step.number}>
            <div className={styles.stepNumber}>{step.number}</div>
            <h3>{step.title}</h3>
            <p>{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
