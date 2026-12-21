import { Navigate, Route, Routes } from 'react-router-dom';

import {
  Cart,
  Menu,
  Home,
  Register,
  Login,
  CompletePayment,
  Checkout,
  NewProduct,
  EditProduct,
  Products,
  Orders,
} from '../containers';

import { UserLayout } from '../layouts/UserLayout';
import { PrivateRoute } from './PrivateRoute';
import { AdminLayout } from '../layouts/AdminLayout';

export function Router() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/cadastro" element={<Register />} />

      <Route element={<PrivateRoute />}>
        <Route element={<UserLayout />}>
          <Route path="/home" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/carrinho" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/complete" element={<CompletePayment />} />
        </Route>
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="/admin/pedidos" element={<Orders />} />
          <Route path="/admin/novo-produto" element={<NewProduct />} />
          <Route path="/admin/editar-produto" element={<EditProduct />} />
          <Route path="/admin/produtos" element={<Products />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
