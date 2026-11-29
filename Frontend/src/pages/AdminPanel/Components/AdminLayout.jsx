import DashboardLayout from '../../../components/DashboardLayout';
import { useApplicationCounts } from '../../../utils/api';
import useTexts from '../../../language/useTexts';

const adminLayoutTexts = {
  da: {
    overview: 'Overblik',
    restaurants: 'Restauranter',
    couriers: 'Chauffører',
    applications: 'Ansøgninger',
    orders: 'Ordrer',
    role: 'Administration',
    user: 'Administrator'
  },
  en: {
    overview: 'Overview',
    restaurants: 'Restaurants',
    couriers: 'Couriers',
    applications: 'Applications',
    orders: 'Orders',
    role: 'Administration',
    user: 'Administrator'
  }
};

export default function AdminLayout({ breadcrumb, children }) {
  const counts = useApplicationCounts();
  const texts = useTexts(adminLayoutTexts);

  const items = [
    { to: '/admin', label: texts.overview },
    { to: '/admin/restauranter', label: texts.restaurants },
    { to: '/admin/chauffoerer', label: texts.couriers },
    {
      to: '/admin/ansoegninger/restaurant',
      label: texts.applications,
      activePath: '/admin/ansoegninger',
      count: counts.total
    },
    { to: '/admin/ordrer', label: texts.orders }
  ];

  return (
    <DashboardLayout role={texts.role} items={items} breadcrumb={breadcrumb} user={texts.user}>
      {children}
    </DashboardLayout>
  );
}
