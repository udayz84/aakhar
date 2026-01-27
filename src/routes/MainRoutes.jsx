import { lazy } from 'react';

// project imports
import MainLayout from 'layout/MainLayout';
import Loadable from 'ui-component/Loadable';

// dashboard routing
const DashboardDefault = Loadable(lazy(() => import('views/dashboard/Default')));

// projects routing
const ProjectsList = Loadable(lazy(() => import('views/projects/ProjectsList')));
const ProjectDetail = Loadable(lazy(() => import('views/projects/ProjectDetail')));
const ProjectForm = Loadable(lazy(() => import('views/projects/ProjectForm')));
const ExcelImport = Loadable(lazy(() => import('views/projects/ExcelImport')));

// sections routing
const HrCompliance = Loadable(lazy(() => import('views/sections/HrCompliance')));
const BankGuarantees = Loadable(lazy(() => import('views/sections/BankGuarantees')));
const Documents = Loadable(lazy(() => import('views/sections/Documents')));
const Subcontractors = Loadable(lazy(() => import('views/sections/Subcontractors')));

// ==============================|| MAIN ROUTING ||============================== //

const MainRoutes = {
  path: '/',
  element: <MainLayout />,
  children: [
    {
      path: '/',
      element: <DashboardDefault />
    },
    {
      path: 'dashboard',
      children: [
        {
          path: 'default',
          element: <DashboardDefault />
        }
      ]
    },
    {
      path: 'projects',
      children: [
        {
          path: '',
          element: <ProjectsList />
        },
        {
          path: 'new',
          element: <ProjectForm />
        },
        {
          path: 'import',
          element: <ExcelImport />
        },
        {
          path: ':id',
          element: <ProjectDetail />
        },
        {
          path: ':id/edit',
          element: <ProjectForm />
        }
      ]
    },
    {
      path: 'sections',
      children: [
        { path: 'hr', element: <HrCompliance /> },
        { path: 'bank-guarantees', element: <BankGuarantees /> },
        { path: 'documents', element: <Documents /> },
        { path: 'subcontractors', element: <Subcontractors /> }
      ]
    }
  ]
};

export default MainRoutes;
