import React from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CarFront, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
export default function Login() {
  const [form,setForm]=useState({email:'customer@rideflow.dev',password:'Customer123!'}); const [error,setError]=useState('');
  const {login}=useAuth(); const navigate=useNavigate();
  const submit=async e=>{e.preventDefault();setError('');try{const u=await login(form.email,form.password);navigate(u.role==='admin'?'/admin':u.role==='driver'?'/driver':'/')}catch(err){setError(err.response?.data?.message||'Unable to sign in.')}};
  return <div className="auth-page"><div className="auth-aside"><div className="brand light"><span className="brand-mark"><CarFront/></span>RideFlow</div><div><p className="eyebrow">SMARTER CITY MOBILITY</p><h1>Every journey,<br/>under control.</h1><p>One connected platform for riders, drivers and fleet operators.</p></div><div className="aside-bottom"><ShieldCheck/> Secure role-based access</div></div><form className="auth-card" onSubmit={submit}><p className="eyebrow">WELCOME BACK</p><h2>Sign in to RideFlow</h2><p className="muted">Use your account to continue.</p>{error&&<div className="alert">{error}</div>}<label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label><button className="btn primary full">Sign in</button><p className="switch">New to RideFlow? <Link to="/register">Create an account</Link></p><div className="demo-note"><b>Demo:</b> customer@rideflow.dev / Customer123!</div></form></div>;
}
