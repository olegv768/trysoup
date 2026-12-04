import type { Company } from '../data/types';
import { homeHref } from '../router';
import { Layout } from '../components/Layout';

export function NotFoundView({ company }: { company: Company }) {
  return (
    <Layout company={company}>
      <div class="container project-hero">
        <div class="project-hero__text">
          <h1 class="headline--medium">This project is not on the list</h1>
          <p class="lead">The link may be old or mistyped.</p>
          <div class="actions">
            <a href={homeHref} class="btn btn--ink">
              See every project
            </a>
          </div>
        </div>
      </div>
    </Layout>
  );
}
