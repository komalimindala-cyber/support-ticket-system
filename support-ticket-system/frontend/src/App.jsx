import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, Link, useNavigate, useParams } from 'react-router-dom';
import api from './api';

function Layout({ children }) {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const logout = () => {
    localStorage.clear();
    navigate('/login');
  };
  return <div>
    <nav className="nav">
      <Link className="brand" to="/dashboard">SupportDesk</Link>
      {user && <span className="user">{user.name} · {user.role}</span>}
      {user && <button className="secondary" onClick={logout}>Logout</button>}
    </nav>
    <main className="container">{children}</main>
  </div>;
}

function Protected({ children }) {
  return localStorage.getItem('token') ? children : <Navigate to="/login" replace />;
}

function Login() {
  const navigate = useNavigate();
  const [form,setForm] = useState({email:'',password:''});
  const [error,setError] = useState('');
  const submit = async e => {
    e.preventDefault(); setError('');
    try {
      const {data}=await api.post('/auth/login',form);
      localStorage.setItem('token',data.token); localStorage.setItem('user',JSON.stringify(data.user));
      navigate('/dashboard');
    } catch(err){setError(err.response?.data?.message || 'Login failed');}
  };
  return <div className="auth-card">
    <h1>Welcome back</h1><p>Sign in to manage support tickets.</p>
    {error&&<div className="error">{error}</div>}
    <form onSubmit={submit}>
      <label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
      <label>Password<input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
      <button>Login</button>
    </form>
    <p>New customer? <Link to="/register">Create account</Link></p>
  </div>;
}

function Register() {
  const navigate=useNavigate();
  const [form,setForm]=useState({name:'',email:'',password:''});
  const [error,setError]=useState('');
  const submit=async e=>{
    e.preventDefault(); setError('');
    try { await api.post('/auth/register',form); navigate('/login'); }
    catch(err){setError(err.response?.data?.message||'Registration failed');}
  };
  return <div className="auth-card">
    <h1>Create account</h1>
    {error&&<div className="error">{error}</div>}
    <form onSubmit={submit}>
      <label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label>
      <label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
      <label>Password<input type="password" minLength="6" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
      <button>Register</button>
    </form>
    <p>Already registered? <Link to="/login">Login</Link></p>
  </div>;
}

function Dashboard() {
  const user=JSON.parse(localStorage.getItem('user')||'null');
  const [tickets,setTickets]=useState([]);
  const [filters,setFilters]=useState({search:'',status:'',priority:''});
  const [loading,setLoading]=useState(true);
  const load=async()=>{
    setLoading(true);
    try { const {data}=await api.get('/tickets',{params:filters}); setTickets(data); }
    finally { setLoading(false); }
  };
  useEffect(()=>{load()},[]);
  const counts={
    total:tickets.length,
    open:tickets.filter(t=>t.status==='open').length,
    progress:tickets.filter(t=>t.status==='in_progress').length,
    resolved:tickets.filter(t=>t.status==='resolved'||t.status==='closed').length
  };
  return <Layout>
    <div className="page-head"><div><h1>{user.role==='agent'?'Agent Dashboard':'My Tickets'}</h1><p>Manage and track support requests.</p></div>
      {user.role==='customer'&&<Link className="button" to="/tickets/new">+ New Ticket</Link>}</div>
    {user.role==='agent'&&<div className="stats">
      <div><b>{counts.total}</b><span>Total</span></div><div><b>{counts.open}</b><span>Open</span></div><div><b>{counts.progress}</b><span>In Progress</span></div><div><b>{counts.resolved}</b><span>Resolved</span></div>
    </div>}
    <div className="filters">
      <input placeholder="Search tickets..." value={filters.search} onChange={e=>setFilters({...filters,search:e.target.value})}/>
      <select value={filters.status} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">All status</option><option value="open">Open</option><option value="in_progress">In Progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select>
      <select value={filters.priority} onChange={e=>setFilters({...filters,priority:e.target.value})}><option value="">All priority</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select>
      <button onClick={load}>Search</button>
    </div>
    {loading?<p>Loading tickets...</p>:tickets.length===0?<div className="empty">No tickets found.</div>:
    <div className="table-wrap"><table><thead><tr><th>ID</th><th>Subject</th><th>Priority</th><th>Status</th><th>Customer</th><th></th></tr></thead>
    <tbody>{tickets.map(t=><tr key={t.id}><td>#{t.id}</td><td><b>{t.subject}</b><small>{t.description}</small></td><td><span className={'badge '+t.priority}>{t.priority}</span></td><td><span className={'badge '+t.status}>{t.status.replace('_',' ')}</span></td><td>{t.customer_name}</td><td><Link to={`/tickets/${t.id}`}>View</Link></td></tr>)}</tbody></table></div>}
  </Layout>;
}

function NewTicket(){
  const navigate=useNavigate(); const [form,setForm]=useState({subject:'',description:'',priority:'medium'}); const [error,setError]=useState('');
  const submit=async e=>{e.preventDefault();try{const {data}=await api.post('/tickets',form);navigate(`/tickets/${data.id}`)}catch(err){setError(err.response?.data?.message||'Failed')}};
  return <Layout><div className="form-card"><h1>Create ticket</h1>{error&&<div className="error">{error}</div>}<form onSubmit={submit}>
    <label>Subject<input required maxLength="200" value={form.subject} onChange={e=>setForm({...form,subject:e.target.value})}/></label>
    <label>Description<textarea required rows="7" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    <label>Priority<select value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}><option>low</option><option>medium</option><option>high</option></select></label>
    <button>Create Ticket</button> <Link className="secondary button" to="/dashboard">Cancel</Link>
  </form></div></Layout>
}

function TicketDetails(){
  const {id}=useParams(); const user=JSON.parse(localStorage.getItem('user')||'null');
  const [ticket,setTicket]=useState(null),[comments,setComments]=useState([]),[agents,setAgents]=useState([]),[comment,setComment]=useState(''),[error,setError]=useState('');
  const load=async()=>{try{
    const requests=[api.get(`/tickets/${id}`),api.get(`/tickets/${id}/comments`)];
    if(user?.role==='agent') requests.push(api.get('/users'));
    const results=await Promise.all(requests);
    setTicket(results[0].data); setComments(results[1].data);
    if(results[2]) setAgents(results[2].data.filter(u=>u.role==='agent'));
  }catch(e){setError(e.response?.data?.message||'Unable to load')}};
  useEffect(()=>{load()},[id]);
  const add=async e=>{e.preventDefault();try{await api.post(`/tickets/${id}/comments`,{comment});setComment('');load()}catch(e){setError(e.response?.data?.message||'Failed')}};
  const update=async patch=>{try{await api.put(`/tickets/${id}`,patch);load()}catch(e){setError(e.response?.data?.message||'Update failed')}};
  const assign=async value=>{try{await api.put(`/tickets/${id}/assign`,{assigned_to:value?Number(value):null});load()}catch(e){setError(e.response?.data?.message||'Assignment failed')}};
  if(error)return <Layout><div className="error">{error}</div></Layout>;
  if(!ticket)return <Layout><p>Loading...</p></Layout>;
  return <Layout><Link to="/dashboard">← Back</Link><div className="ticket-head"><div><h1>{ticket.subject}</h1><p>Ticket #{ticket.id} · {ticket.customer_name}</p></div><span className={'badge '+ticket.status}>{ticket.status.replace('_',' ')}</span></div>
    <div className="detail-grid"><section className="panel"><h3>Description</h3><p className="description">{ticket.description}</p><h3>Conversation</h3>
      {comments.map(c=><div className="comment" key={c.id}><b>{c.user_name} <small>({c.role})</small></b><span>{new Date(c.created_at).toLocaleString()}</span><p>{c.comment}</p></div>)}
      <form onSubmit={add}><textarea required rows="4" placeholder="Write a response..." value={comment} onChange={e=>setComment(e.target.value)}/><button>Add Comment</button></form>
    </section>
    <aside className="panel"><h3>Ticket details</h3><p><b>Priority</b></p>{user.role==='agent'?<select value={ticket.priority} onChange={e=>update({priority:e.target.value})}><option>low</option><option>medium</option><option>high</option></select>:<span className={'badge '+ticket.priority}>{ticket.priority}</span>}
      <p><b>Status</b></p>{user.role==='agent'?<select value={ticket.status} onChange={e=>update({status:e.target.value})}><option>open</option><option>in_progress</option><option>resolved</option><option>closed</option></select>:<span className={'badge '+ticket.status}>{ticket.status}</span>}
      <p><b>Assigned agent</b></p>
      {user.role==='agent' ? <select value={ticket.assigned_to || ''} onChange={e=>assign(e.target.value)}>
        <option value="">Unassigned</option>
        {agents.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
      </select> : <p>{ticket.agent_name||'Unassigned'}</p>}
    </aside></div>
  </Layout>
}

export default function App(){
  return <Routes>
    <Route path="/login" element={<Login/>}/><Route path="/register" element={<Register/>}/>
    <Route path="/dashboard" element={<Protected><Dashboard/></Protected>}/>
    <Route path="/tickets/new" element={<Protected><NewTicket/></Protected>}/>
    <Route path="/tickets/:id" element={<Protected><TicketDetails/></Protected>}/>
    <Route path="*" element={<Navigate to={localStorage.getItem('token')?'/dashboard':'/login'} replace/>}/>
  </Routes>;
}
