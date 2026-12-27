import { HashRouter, Route, Routes } from 'react-router-dom';
import { DataProvider } from './data/DataContext';
import { localStorageAdapter } from './data/storage';
import { Layout } from './components/Layout';
import { Today } from './pages/Today';
import { Animals } from './pages/Animals';
import { AnimalDetail } from './pages/AnimalDetail';
import { AnimalFormPage } from './pages/AnimalForm';
import { CareForm, CareList } from './pages/Care';
import { MovementPage, StockItemFormPage, StockItemPage, StockList } from './pages/Stock';
import { Adoption } from './pages/Adoption';
import { About } from './pages/About';
import { NotFound } from './pages/NotFound';

// Depolama burada seçilir. Gerçek veritabanına geçişte yalnızca bu satır değişir.
const adapter = localStorageAdapter();

export function App() {
  return (
    <DataProvider adapter={adapter}>
      {/* HashRouter: GitHub Pages gibi statik barındırmada ek ayar gerektirmez. */}
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Today />} />
            <Route path="hayvanlar" element={<Animals />} />
            <Route path="hayvanlar/yeni" element={<AnimalFormPage />} />
            <Route path="hayvanlar/:id" element={<AnimalDetail />} />
            <Route path="hayvanlar/:id/duzenle" element={<AnimalFormPage />} />
            <Route path="bakim" element={<CareList />} />
            <Route path="bakim/yeni" element={<CareForm />} />
            <Route path="stok" element={<StockList />} />
            <Route path="stok/yeni" element={<StockItemFormPage />} />
            <Route path="stok/hareket" element={<MovementPage />} />
            <Route path="stok/:id" element={<StockItemPage />} />
            <Route path="stok/:id/duzenle" element={<StockItemFormPage />} />
            <Route path="sahiplendirme" element={<Adoption />} />
            <Route path="hakkinda" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </DataProvider>
  );
}
