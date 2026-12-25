import Header from "@/components/Header";
import Footer from "@/components/Footer";
import HeroSection from "@/components/HeroSection";
import TimelineSection from "@/components/TimelineSection";
import StatsSection from "@/components/StatsSection";
import HighestFundingSection from "@/components/HighestFundingSection";
import NewsSection from "@/components/NewsSection";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main>
        <HeroSection />
        <NewsSection />
        <StatsSection />
        <div className="container grid grid-cols-1 gap-10 pt-10 [overflow-wrap:anywhere] md:grid-cols-2 lg:gap-16 lg:pt-12">
          <HighestFundingSection />
          <TimelineSection />
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
