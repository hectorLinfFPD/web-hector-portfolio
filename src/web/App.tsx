import Navbar from "../components/Navbar/Navbar.jsx";
import Description from "../components/Navbar/Description.jsx";
import ScrollText from "../components/Navbar/ScrollText.jsx";
import ParticlesScene from "../components/About/Particles/Particles.jsx";
import HeroSection from "../components/HeroSection/HeroSection.jsx";
import "./App.css";

function App() {
  return (
    <>
      <HeroSection />
      <Navbar />
      <Description />
      <ScrollText />
      <ParticlesScene />
      <h1>HOla mundo xd</h1>
    </>
  );
}

export default App;
