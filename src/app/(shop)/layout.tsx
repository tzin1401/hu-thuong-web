import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { Tracker, XmasBanner } from '@/components/Chrome';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <XmasBanner />
      <Header />
      <main id="noi-dung">{children}</main>
      <Footer />
      <CartDrawer />
      <Tracker />
    </>
  );
}
