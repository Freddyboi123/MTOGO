import { Navigate, Route, Routes } from 'react-router-dom';
import { isLoggedIn } from '../../utils/api';
import AdminLayout from './Components/AdminLayout';
import Overview from './Components/Overview';
import Restaurants from './Components/Restaurants';
import Couriers from './Components/Couriers';
import Applications from './Components/Applications';
import Orders from './Components/Orders';
import useTexts from '../../language/useTexts';
import useFeatureFlag from '../../featureFlags/useFeatureFlag';

const adminPanelTexts = {
  da: {
    breadcrumb: 'Administration',
    sections: {
      '/': 'Overblik',
      '/restauranter': 'Restauranter',
      '/chauffoerer': 'Chauffører',
      '/ansoegninger/*': 'Ansøgninger',
      '/ordrer': 'Ordrer'
    }
  },
  en: {
    breadcrumb: 'Administration',
    sections: {
      '/': 'Overview',
      '/restauranter': 'Restaurants',
      '/chauffoerer': 'Couriers',
      '/ansoegninger/*': 'Applications',
      '/ordrer': 'Orders'
    }
  }
};

const sections = ['/', '/restauranter', '/chauffoerer', '/ansoegninger/*', '/ordrer'].map((path) => ({ path }));


export default function AdminPanel() {
  const texts = useTexts(adminPanelTexts);
  const driverApplication = useFeatureFlag('driverApplication');

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Routes>
      {sections.map((section) => (
        <Route
          key={section.path}
          path={section.path}
          element={
            <AdminLayout breadcrumb={`${texts.breadcrumb}  /  ${texts.sections[section.path]}`}>
              {section.path === '/' && <Overview />}
              {section.path === '/restauranter' && <Restaurants />}
              {section.path === '/chauffoerer' && <Couriers />}
              {section.path === '/ansoegninger/*' && (
                <Routes>
                  <Route path="restaurant" element={<Applications type="restaurant" />} />
                  {driverApplication && <Route path="chauffoer" element={<Applications type="chauffoer" />} />}
                  <Route path="*" element={<Navigate to="restaurant" replace />} />
                </Routes>
              )}
              {section.path === '/ordrer' && <Orders />}
            </AdminLayout>
          }
        />
      ))}
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
