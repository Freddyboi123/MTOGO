import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import DashboardLayout from '../../components/DashboardLayout';
import StatCard from '../../components/StatCard';
import dash from '../../components/DashboardLayout.module.css';
import ui from '../../styles/shared.module.css';
import { getManagementDashboard, getUser, isLoggedIn } from '../../utils/api';
import useLanguage from '../../language/useLanguage';
import useTexts from '../../language/useTexts';

const managementTexts = {
  da: {
    role: 'Ledelse',
    nav: 'Dashboard',
    breadcrumb: 'Ledelse  /  Dashboard',
    user: 'Ledelse',
    eyebrow: 'Ledelse',
    title: 'Dashboard',
    subtitle: (days) => `Ordrer lige nu og gennemsnit for de seneste ${days} dage.`,
    openOrders: 'Åbne ordrer',
    openOrdersNote: 'Endnu ikke leveret eller annulleret',
    ordersPer24Hours: 'Ordrer pr. 24 timer',
    ordersPer24HoursNote: (days) => `Gennemsnit for de seneste ${days} dage`,
    processingTime: 'Behandlingstid',
    processingTimeNote: 'Gennemsnit fra bestilling til levering',
    minutes: (value) => `${value} min.`,
    noData: 'Ingen leveringer endnu',
    onlyManagement: 'Kun ledelsen har adgang til dashboardet.'
  },
  en: {
    role: 'Management',
    nav: 'Dashboard',
    breadcrumb: 'Management  /  Dashboard',
    user: 'Management',
    eyebrow: 'Management',
    title: 'Dashboard',
    subtitle: (days) => `Orders right now and averages for the last ${days} days.`,
    openOrders: 'Open orders',
    openOrdersNote: 'Not yet delivered or cancelled',
    ordersPer24Hours: 'Orders per 24 hours',
    ordersPer24HoursNote: (days) => `Average for the last ${days} days`,
    processingTime: 'Processing time',
    processingTimeNote: 'Average from order to delivery',
    minutes: (value) => `${value} min`,
    noData: 'No deliveries yet',
    onlyManagement: 'Only management can open the dashboard.'
  }
};

export default function ManagementDashboard() {
  const texts = useTexts(managementTexts);
  const { language } = useLanguage();
  const loggedIn = isLoggedIn();
  const isManagement = loggedIn && (getUser().roles ?? []).includes('OWNER');
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isManagement) return;
    getManagementDashboard()
      .then((res) => setDashboard(res.data))
      .catch((err) => setError(err.message));
  }, [isManagement]);

  if (!loggedIn) {
    return <Navigate to="/login" replace />;
  }

  if (!isManagement) {
    return <p className={ui.page}>{texts.onlyManagement}</p>;
  }

  const days = dashboard?.periodDays;
  const number = (value) => Number(value).toLocaleString(language === 'en' ? 'en-GB' : 'da-DK');
  const processingTime = !dashboard
    ? '–'
    : dashboard.averageProcessingMinutes == null
      ? texts.noData
      : texts.minutes(number(dashboard.averageProcessingMinutes));

  return (
    <DashboardLayout role={texts.role} items={[{ to: '/ledelse', label: texts.nav }]} breadcrumb={texts.breadcrumb} user={texts.user}>
      <div className={dash.head}>
        <div>
          <p className={ui.eyebrow}>{texts.eyebrow}</p>
          <h1 className={dash.title}>{texts.title}</h1>
          {dashboard && <p className={dash.subtitle}>{texts.subtitle(days)}</p>}
        </div>
      </div>

      {error && <p role="alert">{error}</p>}

      <div className={dash.statGrid}>
        <StatCard label={texts.openOrders} value={dashboard ? number(dashboard.openOrders) : '–'} note={texts.openOrdersNote} />
        <StatCard
          label={texts.ordersPer24Hours}
          value={dashboard ? number(dashboard.ordersPer24Hours) : '–'}
          note={dashboard ? texts.ordersPer24HoursNote(days) : ''}
        />
        <StatCard label={texts.processingTime} value={processingTime} note={texts.processingTimeNote} />
      </div>
    </DashboardLayout>
  );
}
