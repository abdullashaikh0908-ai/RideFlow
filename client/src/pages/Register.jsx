import React from 'react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
export default function Register() {
 const [form,setForm]=useState({name:'',email:'',phone:'',password:''});const [error,setError]=useState('');const {register}=useAuth();const nav=useNavigate();
 const submit=async e=>{e.preventDefault();try{await register(form);nav('/')}catch(err){setError(err.response?.data?.message||'Registration failed.')}};
 return <div className="auth-page"><div className="auth-aside"><div className="brand light">RideFlow</div><div><p className="eyebrow">YOUR RIDE STARTS HERE</p><h1>Move with<br/>confidence.</h1><p>Book, manage and follow every trip in one place.</p></div></div><form className="auth-card" onSubmit={submit}><p className="eyebrow">GET STARTED</p><h2>Create your account</h2>{error&&<div className="alert">{error}</div>}{[['name','Full name','text'],['email','Email address','email'],['phone','Phone number','tel'],['password','Password (8+ characters)','password']].map(([k,l,t])=><label key={k}>{l}<input type={t} required={k!=='phone'} minLength={k==='password'?8:undefined} value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/></label>)}<button className="btn primary full">Create account</button><p className="switch">Already registered? <Link to="/login">Sign in</Link></p></form></div>;
}
