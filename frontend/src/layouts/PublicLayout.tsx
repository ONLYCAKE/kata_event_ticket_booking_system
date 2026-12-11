import { Outlet } from 'react-router-dom';
import { Footer } from '../components/common/Footer';
import { Navbar } from '../components/common/Navbar';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#17172B] text-[#F8F8FC]">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
