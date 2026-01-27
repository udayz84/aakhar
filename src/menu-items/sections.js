// assets
import { IconShieldCheck, IconFileText, IconBuildingBank, IconUsers } from '@tabler/icons-react';

// constant
const icons = { IconShieldCheck, IconFileText, IconBuildingBank, IconUsers };

// ==============================|| SECTIONS MENU ITEMS ||============================== //

const sections = {
  id: 'sections',
  title: 'Sections',
  type: 'group',
  children: [
    {
      id: 'hr-compliance',
      title: 'HR / Compliance',
      type: 'item',
      url: '/sections/hr',
      icon: icons.IconShieldCheck,
      breadcrumbs: true
    },
    {
      id: 'bank-guarantees',
      title: 'Bank Guarantees',
      type: 'item',
      url: '/sections/bank-guarantees',
      icon: icons.IconBuildingBank,
      breadcrumbs: true
    },
    {
      id: 'documents',
      title: 'Documents / Links',
      type: 'item',
      url: '/sections/documents',
      icon: icons.IconFileText,
      breadcrumbs: true
    },
    {
      id: 'subcontractors',
      title: 'Subcontractors',
      type: 'item',
      url: '/sections/subcontractors',
      icon: icons.IconUsers,
      breadcrumbs: true
    }
  ]
};

export default sections;

