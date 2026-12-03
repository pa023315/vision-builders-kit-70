import { Link } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { CrowdfundingTrackerSection } from "@/components/CrowdfundingTrackerSection";
import { trackerDescription, trackerHeading } from "@/lib/page-seo";

const CrowdfundingTracker = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8">
        <div className="mb-8">
          <h1 className="mb-4 text-4xl font-bold">
            {trackerHeading}
          </h1>
          <p className="text-lg text-muted-foreground">
            {trackerDescription}
          </p>
        </div>

        <CrowdfundingTrackerSection />
        <Link to="/global-data" className="text-sm text-primary underline underline-offset-4">
          國際電子遊戲募資數據
        </Link>
      </main>
      <Footer />
    </div>
  );
};

export default CrowdfundingTracker;
