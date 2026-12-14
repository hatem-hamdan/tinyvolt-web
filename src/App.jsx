import { Component, lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { StoreProvider } from "./context/StoreContext";
import { HomePage } from "./pages/HomePage";
import { useStore } from "./context/StoreContext";

const MiniHomePage = lazy(() => import("./pages/MiniHomePage").then((module) => ({ default: module.MiniHomePage })));
const ProductPage = lazy(() => import("./pages/ProductPage").then((module) => ({ default: module.ProductPage })));

const CheckoutPage = lazy(() => import("./pages/CheckoutPage").then((module) => ({ default: module.CheckoutPage })));
const OrdersPage = lazy(() => import("./pages/OrdersPage").then((module) => ({ default: module.OrdersPage })));
const OrderPage = lazy(() => import("./pages/OrderPage").then((module) => ({ default: module.OrderPage })));
const OrderLinkPage = lazy(() => import("./pages/OrderLinkPage").then((module) => ({ default: module.OrderLinkPage })));
const InfoPage = lazy(() => import("./pages/InfoPage").then((module) => ({ default: module.InfoPage })));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage").then((module) => ({ default: module.ResetPasswordPage })));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage").then((module) => ({ default: module.AdminDashboardPage })));

class RouteError extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <p className="store-note">
          الصفحة ما اشتغلت. حدّث الصفحة وحاول مرة ثانية.
        </p>
      );
    }

    return this.props.children;
  }
}

function HomeRoute() {
  const { storefront } = useStore();
  return storefront === "mini" ? <MiniHomePage /> : <HomePage />;
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/product" element={<ProductPage />} />
              <Route path="/product/:slug" element={<ProductPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/about" element={<InfoPage />} />
              <Route path="/shipping-info" element={<InfoPage />} />
              <Route path="/returns-policy" element={<InfoPage />} />
              <Route path="/terms" element={<InfoPage />} />
              <Route path="/licenses" element={<InfoPage />} />
              <Route path="/privacy" element={<InfoPage />} />
              <Route path="/checkout" element={<RouteError><CheckoutPage /></RouteError>} />
              <Route path="/orders" element={<OrdersPage />} />
              <Route path="/orders/:orderNumber" element={<OrderPage />} />
              <Route path="/o/:orderNumber" element={<OrderLinkPage />} />
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/activity" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/orders" element={<Navigate to="/admin" replace />} />
              <Route path="/admin/returns" element={<Navigate to="/admin" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </StoreProvider>
  );
}
