import ui from '../../../styles/shared.module.css';
import dash from '../../../components/DashboardLayout.module.css';
import useTexts from '../../../language/useTexts';

const pageHeadTexts = {
  da: { eyebrow: 'Partneradministration' },
  en: { eyebrow: 'Partner administration' }
};

export default function PageHead({ title, subtitle }) {
  const texts = useTexts(pageHeadTexts);

  return (
    <div className={dash.head}>
      <div>
        <p className={ui.eyebrow}>{texts.eyebrow}</p>
        <h1 className={dash.title}>{title}</h1>
        <p className={dash.subtitle}>{subtitle}</p>
      </div>
    </div>
  );
}
