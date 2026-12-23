import type { Stage } from '../types';

export const STAGES: Stage[] = [
  {
    id: 'foundations',
    number: 1,
    title: 'Foundations',
    subtitle: 'Core Python syntax, Git workflows, data structures, files, and error handling.',
  },
  {
    id: 'building-blocks',
    number: 2,
    title: 'Building Blocks',
    subtitle: 'Object-oriented design, clean project layout, HTTP/REST, and relational SQL.',
  },
  {
    id: 'backend-core',
    number: 3,
    title: 'Backend Core',
    subtitle: 'FastAPI services, code quality, PostgreSQL with SQLAlchemy 2.0, Pydantic & Alembic.',
  },
  {
    id: 'production',
    number: 4,
    title: 'Production Ready',
    subtitle: 'Authentication, automated testing, cloud deployment, and presenting your work.',
  },
];
