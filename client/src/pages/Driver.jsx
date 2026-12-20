import React from 'react';
import { useEffect, useState } from 'react';
import { Check, Play, CheckCircle2 } from 'lucide-react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import RideCard from '../components/RideCard';
export default function Driver() {
 const {user}=useAuth();const [rides,setRides]=useState([]);const [available,setAvailable]=useState(user?.isAvailable);const [error,setError]=useState('');
 const load=()=>api.get('/driver/rides').then(r=>setRides(r.data.rides)).catch(e=>setError(e.response?.data?.message||'Unable to load rides.'));
 useEffect(()=>{load()},[]);
 const availability=async v=>{try{const {data}=await api.patch('/driver/availability',{isAvailable:v});setAvailable(data.isAvailable)}catch(e){setError(e.response?.data?.message||'Update failed.')}}
 const status=async(id,s)=>{try{await api.patch(`/driver/rides/${id}/status`,{status:s});load()}catch(e){setError(e.response?.data?.message||'Status update failed.')}}
 const next={assigned:['accepted','Accept ride',Check],accepted:['in_progress','Start trip',Play],in_progress:['completed','Complete trip',CheckCircle2]};
 return <><div className="page-heading"><div><p className="eyebrow">DRIVER PORTAL</p><h1>Driver workspace</h1><p className="muted">Manage assigned trips and availability.</p></div><label className="availability"><input type="checkbox" checked={!!available} onChange={e=>availability(e.target.checked)}/> Available for rides</label></div>{error&&<div className="alert">{error}</div>}<div className="ride-list">{rides.length?rides.map(r=><RideCard key={r._id} ride={r} actions={next[r.status]&&<button className="btn primary small" onClick={()=>status(r._id,next[r.status][0])}>{(()=>{const I=next[r.status][2];return <I size={15}/>})()}{next[r.status][1]}</button>}/>):<div className="empty">No assigned rides right now.</div>}</div></>;
}
