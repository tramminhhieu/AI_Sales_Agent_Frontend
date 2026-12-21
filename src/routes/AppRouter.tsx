import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import AuthLayout from "@/layouts/AuthLayout";
import Login from "@/features/auth/pages/Login";
import ProductList from "@/features/catalog/pages/ProductList";
import NotFound from "@/pages/NotFound";
import PrivateRoute from "./PrivateRoute";
import ManagementLayout from "@/layouts/ManagementLayout";
import CategoryList from "@/features/catalog/pages/CategoryList";
import AccountSettings from "@/features/auth/pages/AccountSettings";
import StaffList from "@/features/shop/pages/StaffList";
import { RoleType } from "@/features/auth/types/enums";
import RoleRoute from "./RoleRoute";
import ProductDetail from "@/features/catalog/pages/ProductDetail";
import ProductForm from "@/features/catalog/pages/ProductForm";
import StockLevels from "@/features/inventory/pages/StockLevels";
import StockHistory from "@/features/inventory/pages/StockHistory";
import StockSlip from "@/features/inventory/pages/StockSlip";
/**
 * URL → page.
 * TODO: khi có DashboardLayout, bọc các route private trong <Route element={<DashboardLayout />}>,
 * và route chỉ cho OWNER bọc thêm <RoleRoute allowedRoles={[RoleType.OWNER]} />.
 */
export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          {/* /forgot-password: chưa làm, hiện đang rơi vào NotFound */}
        </Route>

        {/* Private */}
        <Route element={<PrivateRoute />}>
          <Route element={<ManagementLayout />}>
            <Route path="/" element={<Navigate to="/products" replace />} />
            <Route path="/account" element={<AccountSettings />} />
            <Route path="/products" element={<ProductList />} />
            <Route path="/products/new" element={<ProductForm />} />
            <Route path="/products/:id" element={<ProductDetail />} />
            <Route path="/products/:id/edit" element={<ProductForm />} />
            <Route path="/categories" element={<CategoryList />} />
            <Route path="/inventory" element={<StockLevels />} />
            <Route path="/inventory/slip" element={<StockSlip />} />
            <Route path="/inventory/history" element={<StockHistory />} />
            {/* Chỉ OWNER: staff gõ thẳng URL cũng bị đưa về "/" */}
            <Route element={<RoleRoute allowedRoles={[RoleType.OWNER]} />}>
              <Route path="/members" element={<StaffList />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}
