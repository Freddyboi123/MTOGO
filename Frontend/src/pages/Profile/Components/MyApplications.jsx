import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import ui from '../../../styles/shared.module.css';
import DriverApplication from '../../DriverApplication/DriverApplication';
import ApplicationSwitch from './ApplicationSwitch';
import RestaurantApplications from './RestaurantApplications';

const applicationTypes = [
  { value: 'restaurant', label: 'Restaurant ansøgninger' },
  { value: 'driver', label: 'Driver ansøgninger' }
];

export default function MyApplications() {
  const location = useLocation();
  const [type, setType] = useState(location.state?.applicationType ?? 'restaurant');

  return (
    <>
      <div className={ui.block}>
        <h2>Mine ansøgninger</h2>
        <ApplicationSwitch options={applicationTypes} selected={type} onSelect={setType} />
      </div>

      {type === 'restaurant' && <RestaurantApplications />}
      {type === 'driver' && <DriverApplication />}
    </>
  );
}
