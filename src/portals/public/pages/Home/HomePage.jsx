import HomeHero from './HomeHero';
import RegistryStrip from '../../components/RegistryStrip';
import { LatestAnnouncements, ServiceCatalogue } from './HomeBlocks';
import { HelpBlock, KnowYourRights, PublicationsTeaser } from './HomeInfoBlocks';

/**
 * Landing page. The government header and footer are rendered by PublicLayout.
 */
export default function HomePage() {
  return (
    <>
      <HomeHero />
      <RegistryStrip />
      <ServiceCatalogue />
      <LatestAnnouncements />
      <KnowYourRights />
      <PublicationsTeaser />
      <HelpBlock />
    </>
  );
}
