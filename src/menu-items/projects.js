// assets
import { IconFolder, IconFileUpload, IconPlus } from '@tabler/icons-react';

// constant
const icons = { IconFolder, IconFileUpload, IconPlus };

// ==============================|| PROJECTS MENU ITEMS ||============================== //

const projects = {
  id: 'projects',
  title: 'Projects',
  type: 'group',
  children: [
    {
      id: 'projects-list',
      title: 'All Projects',
      type: 'item',
      url: '/projects',
      icon: icons.IconFolder,
      breadcrumbs: false
    },
    {
      id: 'projects-add',
      title: 'Add Project',
      type: 'item',
      url: '/projects/new',
      icon: icons.IconPlus,
      breadcrumbs: false
    },
    {
      id: 'projects-import',
      title: 'Import Excel',
      type: 'item',
      url: '/projects/import',
      icon: icons.IconFileUpload,
      breadcrumbs: false
    }
  ]
};

export default projects;
