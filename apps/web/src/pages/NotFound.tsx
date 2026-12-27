import { Link } from 'react-router-dom';
import { Empty } from '../components/ui';

export function NotFound({ what = 'Sayfa' }: { what?: string }) {
  return (
    <div className="page">
      <Empty title={`${what} bulunamadı`}>
        Kayıt silinmiş ya da demo verileri sıfırlanmış olabilir.{' '}
        <Link to="/">Bugün ekranına dön</Link>
      </Empty>
    </div>
  );
}
