import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Route } from 'lucide-react';
import useJourneyStore from '../store/journeyStore';
import JourneyCard from '../components/JourneyCard';
import EmptyState from '../components/EmptyState';
import Loader from '../components/Loader';

export default function JourneyListPage() {
  const { journeys, fetchAll, loading } = useJourneyStore();
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchAll();
  }, []);

  const filtered = filter ? journeys.filter((j) => j.status === filter) : journeys;

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">My Journeys</h1>
        <Link to="/journey/new">
          <button className="btn-primary px-4 py-2.5 flex items-center gap-2 text-sm">
            <Plus size={18} /> New Journey
          </button>
        </Link>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto scrollbar-hide">
        <button onClick={() => setFilter('')} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${!filter ? 'bg-teal-600 text-white' : 'glass'}`}>All</button>
        <button onClick={() => setFilter('ACTIVE')} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${filter === 'ACTIVE' ? 'bg-teal-600 text-white' : 'glass'}`}>Active</button>
        <button onClick={() => setFilter('CHECK_IN_REQUIRED')} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${filter === 'CHECK_IN_REQUIRED' ? 'bg-teal-600 text-white' : 'glass'}`}>Check-in Due</button>
        <button onClick={() => setFilter('COMPLETED')} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${filter === 'COMPLETED' ? 'bg-teal-600 text-white' : 'glass'}`}>Completed</button>
        <button onClick={() => setFilter('CANCELLED')} className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${filter === 'CANCELLED' ? 'bg-teal-600 text-white' : 'glass'}`}>Cancelled</button>
      </div>

      {loading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Route} title="No Journeys Found" message="Create a safety journey to start monitoring your safety." action={<Link to="/journey/new"><button className="btn-primary px-5 py-2.5 text-sm">Create Journey</button></Link>} />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map((j) => (
            <Link key={j._id} to={`/journey/${j._id}`}>
              <JourneyCard journey={j} />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
