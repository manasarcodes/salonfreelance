import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { LanguageProvider } from "./context/LanguageContext";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { BookingPage } from "./pages/BookingPage";
import { ConsultationQuizPage } from "./pages/ConsultationQuizPage";
import { CustomerPortalPage } from "./pages/CustomerPortalPage";
import { HomePage } from "./pages/HomePage";
import { MenServicesPage } from "./pages/MenServicesPage";
import { PaymentExperiencePage } from "./pages/PaymentExperiencePage";
import { PortalAccessPage } from "./pages/PortalAccessPage";
import { ServiceDetailPage } from "./pages/ServiceDetailPage";
import { ServicesPage } from "./pages/ServicesPage";

export function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/men-services" element={<MenServicesPage />} />
            <Route path="/services/:id" element={<ServiceDetailPage />} />
            <Route path="/consultation" element={<ConsultationQuizPage />} />
            <Route path="/book" element={<BookingPage />} />
            <Route path="/payment" element={<PaymentExperiencePage />} />
            <Route path="/access" element={<PortalAccessPage />} />
            <Route path="/portal" element={<CustomerPortalPage />} />
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </LanguageProvider>
  );
}

export default App;
