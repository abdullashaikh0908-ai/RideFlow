
import React from 'react';
import { useEffect, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import api from '../api';
import RideCard from '../components/RideCard';
export default function MyRides() {
 const [rides,setRides]=useState([]);const [error,setError]=useState('');
 const load=()=>api.get('/rides/my').then(r=>setRides(r.data.rides)).catch(e=>setError(e.response?.data?.message||'Could not load rides.'));
 useEffect(()=>{load()},[]);
 const cancel=async id=>{try{await api.patch(`/rides/${id}/cancel`);load()}catch(e){setError(e.response?.data?.message||'Unable to cancel ride.')}};
 return <><div className="page-heading"><div><p className="eyebrow">YOUR ACTIVITY</p><h1>My rides</h1><p className="muted">Review your bookings and current trip status.</p></div><button className="btn secondary" onClick={load}><RefreshCw size={16}/> Refresh</button></div>{error&&<div className="alert">{error}</div>}<div className="ride-list">{rides.length?rides.map(r=><RideCard key={r._id} ride={r} actions={['requested','assigned'].includes(r.status)&&<button className="btn danger small" onClick={()=>cancel(r._id)}><X size={15}/> Cancel ride</button>}/>):<div className="empty">No rides yet. Book your first ride from the dashboard.</div>}</div></>;
}
