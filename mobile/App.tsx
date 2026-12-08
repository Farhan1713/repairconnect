import RepairAssistant from './components/RepairAssistant';
import TechDirectory from './components/TechDirectory';
import FadeInCard from './components/FadeInCard';
import TechMap from './components/TechMap';
import StarRating from './components/StarRating';
import DatePickerField from './components/DatePickerField';
const fmt = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
import { useState, useEffect, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Image } from 'react-native';
import { pickAndUpload } from './upload';
import Hero from './Hero';
import DeviceClassifier from './Classifier';
import { Picker } from '@react-native-picker/picker';
import * as SecureStore from 'expo-secure-store';
import Bookings from './Bookings';
import Community from './Community';
import Tutorials from './Tutorials';
import Verify from './Verify';

const API = 'http://30.30.10.200:5000';
const LIMIT = 5;
const DEVICES = ['Phone', 'Laptop', 'Tablet', 'TV', 'Refrigerator', 'Washing Machine', 'Other'];

async function api(path: string, method = 'GET', body?: any, token?: string) {
  const res = await fetch(API + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

const errText = (e: any) =>
  e.message === 'Network request failed' ? 'Cannot reach server' : e.message;

function Dropdown({ value, onChange, items }: any) {
  return (
    <View style={s.pickerBox}>
      <Picker selectedValue={value} onValueChange={onChange}>
        {items.map((i: any) => (
          <Picker.Item key={i.value} label={i.label} value={i.value} />
        ))}
      </Picker>
    </View>
  );
}

function Btn({ title, onPress, light }: any) {
  return (
    <TouchableOpacity style={[s.btn, light && s.btnLight]} onPress={onPress}>
      <Text style={[s.btnText, light && s.btnTextLight]}>{title}</Text>
    </TouchableOpacity>
  );
}

function Login({ onLogin, onRegister }: any) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');

  const submit = async () => {
    try {
      setErr('');
      const d = await api('/api/auth/login', 'POST', { email, password });
      await onLogin(d.token, d.user);
    } catch (e: any) {
      setErr(errText(e));
    }
  };

  return (
    <ScrollView contentContainerStyle={s.box} keyboardShouldPersistTaps="handled">
      <Hero title="RepairConnect" subtitle="Fix it. Fast." />
      <TextInput style={s.input} placeholder="Email" autoCapitalize="none"
        keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholder="Password" secureTextEntry
        value={password} onChangeText={setPassword} />
      {!!err && <Text style={s.err}>{err}</Text>}
      <Btn title="Log in" onPress={submit} />
      <Btn title="Create an account" onPress={onRegister} light />
    </ScrollView>
  );
}

function Register({ onDone }: any) {
  const [username, setUsername] = useState('');
  const [avail, setAvail] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('customer');
  const [err, setErr] = useState('');

  const check = async (u: string) => {
    setUsername(u);
    if (u.length < 3) return setAvail('At least 3 characters');
    try {
      const d = await api(`/api/auth/check-username?u=${encodeURIComponent(u)}`);
      setAvail(d.available ? '✓ Available' : '✗ Taken');
    } catch {
      setAvail('Cannot reach server');
    }
  };

  const submit = async () => {
    try {
      setErr('');
      await api('/api/auth/register', 'POST', { username, email, phone, password, role });
      onDone();
    } catch (e: any) {
      setErr(errText(e));
    }
  };

  return (
    <ScrollView contentContainerStyle={s.box} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Create account</Text>
      <TextInput style={s.input} placeholder="Username" autoCapitalize="none"
        value={username} onChangeText={check} />
      <Text style={s.hint}>{avail}</Text>
      <TextInput style={s.input} placeholder="Email" autoCapitalize="none"
        keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholder="Phone (optional)" keyboardType="phone-pad"
        value={phone} onChangeText={setPhone} />
      <TextInput style={s.input} placeholder="Password" secureTextEntry
        value={password} onChangeText={setPassword} />
      <Text style={s.label}>I am a</Text>
      <Dropdown value={role} onChange={setRole}
        items={[{ label: 'Customer', value: 'customer' }, { label: 'Technician', value: 'technician' }]} />
      {!!err && <Text style={s.err}>{err}</Text>}
      <Btn title="Register" onPress={submit} />
      <Btn title="Back to login" onPress={onDone} light />
    </ScrollView>
  );
}

function TechProfile({ token, onSaved, onLogout }: any) {
  const [shop, setShop] = useState('');
  const [skills, setSkills] = useState('');
  const [address, setAddress] = useState('');
  const [err, setErr] = useState('');

  const submit = async () => {
    if (!shop.trim()) return setErr('Shop name is required');
    try {
      setErr('');
      await api('/api/technicians/become', 'POST',
        { shop_name: shop, skills, address }, token);
      onSaved();
    } catch (e: any) {
      setErr(errText(e));
    }
  };

  return (
    <ScrollView contentContainerStyle={s.box} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Technician profile</Text>
      <Text style={s.hint}>Fill this in once so you can send quotes.</Text>
      <TextInput style={s.input} placeholder="Shop name" value={shop} onChangeText={setShop} />
      <TextInput style={s.input} placeholder="Skills (e.g. phone, laptop)"
        value={skills} onChangeText={setSkills} />
      <TextInput style={s.input} placeholder="Address" value={address} onChangeText={setAddress} />
      {!!err && <Text style={s.err}>{err}</Text>}
      <Btn title="Save profile" onPress={submit} />
      <Btn title="Log out" onPress={onLogout} light />
    </ScrollView>
  );
}

function QuoteForm({ requestId, token, onSent }: any) {
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('');
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');

  const send = async () => {
    try {
      setMsg('');
      await api('/api/quotations', 'POST', {
        request_id: requestId,
        price: parseFloat(price),
        estimated_days: days ? parseInt(days, 10) : null,
        note,
      }, token);
      onSent();
    } catch (e: any) {
      setMsg(errText(e));
    }
  };

  return (
    <View style={{ marginTop: 8 }}>
      <TextInput style={s.input} placeholder="Price" keyboardType="numeric"
        value={price} onChangeText={setPrice} />
      <TextInput style={s.input} placeholder="Estimated days" keyboardType="numeric"
        value={days} onChangeText={setDays} />
      <TextInput style={s.input} placeholder="Note" value={note} onChangeText={setNote} />
      {!!msg && <Text style={s.err}>{msg}</Text>}
      <Btn title="Send quote" onPress={send} />
    </View>
  );
}

function QuotesPanel({ requestId, token, onBooked }: any) {
  const [quotes, setQuotes] = useState<any[]>([]);
  const [date, setDate] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    api(`/api/quotations/request/${requestId}`, 'GET', undefined, token)
      .then(setQuotes)
      .catch((e: any) => setMsg(errText(e)));
  }, [requestId]);

  const accept = async (id: number) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setMsg('Enter the appointment date as YYYY-MM-DD');
    try {
      setMsg('');
      await api(`/api/quotations/${id}/accept`, 'POST', { appointment_date: date }, token);
      onBooked();
    } catch (e: any) {
      setMsg(errText(e));
    }
  };

  return (
    <View style={{ marginTop: 8 }}>
   <DatePickerField onChange={(d) => setDate(fmt(d))} />
    {!!msg && <Text style={s.err}>{msg}</Text>}
   <FadeInCard><TechMap /></FadeInCard>
   
   <StarRating onRate={(n) => console.log('rated', n)} />
      {quotes.length === 0 && !msg && <Text style={s.hint}>No quotes yet</Text>}
      {quotes.map(q => (
        <View key={q.id} style={s.quote}>
          <Text style={s.cardTitle}>{q.technician_name} ({Number(q.avg_rating) > 0 ? '★' + q.avg_rating : 'no ratings'}): {q.price}</Text>
          <Text>{q.estimated_days ? `${q.estimated_days} day(s)` : 'Time not given'}</Text>
          {!!q.note && <Text>{q.note}</Text>}
          <Btn title="Accept" onPress={() => accept(q.id)} />
        </View>
      ))}
    </View>
  );
}

function Home({ token, user, onLogout }: any) {
  const isTech = user.role === 'technician';
  const [hasProfile, setHasProfile] = useState<boolean | null>(isTech ? null : true);
  const [device, setDevice] = useState('Phone');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [problem, setProblem] = useState('');
  const [budget, setBudget] = useState('');
  const [service, setService] = useState('pickup');
  const [photo, setPhoto] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [mlLabel, setMlLabel] = useState('');
  const [mlBusy, setMlBusy] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [openId, setOpenId] = useState<number | null>(null);
  const [tab, setTab] = useState<'requests' | 'bookings' | 'community' | 'tutorials' | 'verify'>('requests');
  const [msg, setMsg] = useState('');

  const checkProfile = useCallback(async () => {
    if (!isTech) return;
    try {
      await api('/api/technicians/me', 'GET', undefined, token);
      setHasProfile(true);
    } catch (e: any) {
      if (e.message === 'Invalid token') onLogout();
      else if (e.message === 'No profile') setHasProfile(false);
      else { setHasProfile(true); setMsg(errText(e)); }
    }
  }, [isTech, token]);

  useEffect(() => { checkProfile(); }, [checkProfile]);

  const load = useCallback(async (p: number) => {
    try {
      const path = isTech ? 'open' : 'mine';
      const d = await api(`/api/requests/${path}?page=${p}&limit=${LIMIT}`, 'GET', undefined, token);
      setItems(d.data);
      setPage(d.page);
      setTotalPages(Math.max(d.totalPages, 1));
    } catch (e: any) {
      if (e.message === 'Invalid token') onLogout();
      else setMsg(errText(e));
    }
  }, [isTech, token]);

  useEffect(() => { load(1); }, [load]);

  const pickPhoto = async () => {
    try {
      setMsg('');
      setUploading(true);
      const url = await pickAndUpload();
      if (url) { setPhoto(url); setMlLabel(''); setMlBusy(true); }
    } catch (e: any) {
      setMsg(errText(e));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    if (!problem.trim()) return setMsg('Describe the problem');
    try {
      await api('/api/requests', 'POST', {
        device_category: device,
        brand: brand || null,
        model: model || null,
        problem,
        budget: budget ? parseFloat(budget) : null,
        service_type: service,
        image_url: photo,
        ml_prediction: mlLabel || null,
      }, token);
      setBrand(''); setModel(''); setProblem(''); setBudget(''); setPhoto(null); setMlLabel('');
      setMsg('Request submitted ✓');
      load(1);
    } catch (e: any) {
      setMsg(errText(e));
    }
  };

  if (isTech && hasProfile === null) {
    return <View style={s.box}><Text>Loading...</Text></View>;
  }
  if (isTech && hasProfile === false) {
    return <TechProfile token={token} onSaved={() => setHasProfile(true)} onLogout={onLogout} />;
  }

  if (tab === 'bookings') {
    return <Bookings token={token} onBack={() => setTab('requests')} onLogout={onLogout} />;
  }

  if (tab === 'tutorials') {
    return <Tutorials token={token} canAdd={isTech} onBack={() => setTab('requests')} onLogout={onLogout} />;
  }
  if (tab === 'verify') {
    return <Verify token={token} onBack={() => setTab('requests')} onLogout={onLogout} />;
  }
  if (tab === 'community') {
    return <Community token={token} onBack={() => setTab('requests')} onLogout={onLogout} />;
  }

  const toggle = (id: number) => setOpenId(openId === id ? null : id);

  return (
    <ScrollView contentContainerStyle={s.box} keyboardShouldPersistTaps="handled">
      <Hero title={'Hello, ' + user.username} subtitle={isTech ? 'Technician dashboard' : 'Your repair requests'} />
      <Text style={s.hint}>Role: {user.role}</Text>
      <Btn title="My bookings" onPress={() => setTab('bookings')} light />
      <Btn title="Community" onPress={() => setTab('community')} light />
      <Btn title="Tutorials" onPress={() => setTab('tutorials')} light />
      <Btn title="Verify account" onPress={() => setTab('verify')} light />

      {!isTech && (
        <>
          <Text style={s.label}>New repair request</Text>
          <Dropdown value={device} onChange={setDevice}
            items={DEVICES.map(d => ({ label: d, value: d }))} />
          <TextInput style={s.input} placeholder="Brand" value={brand} onChangeText={setBrand} />
          <TextInput style={s.input} placeholder="Model" value={model} onChangeText={setModel} />
          <TextInput style={[s.input, { height: 80 }]} placeholder="Describe the problem"
            multiline value={problem} onChangeText={setProblem} />
          <TextInput style={s.input} placeholder="Budget" keyboardType="numeric"
            value={budget} onChangeText={setBudget} />
          <Dropdown value={service} onChange={setService}
            items={[{ label: 'Pickup', value: 'pickup' }, { label: 'On-site', value: 'onsite' }]} />
          <Btn light title={uploading ? 'Uploading...' : photo ? 'Change photo' : 'Add photo'} onPress={pickPhoto} />
          {!!photo && <Image source={{ uri: photo }} style={s.photo} />}
          {!!photo && (
            <DeviceClassifier
              photoUrl={photo}
              onResult={(cat: string, label: string) => { if (cat) if (cat) setDevice(cat); setMlLabel(label); setMlBusy(false); }}
              onError={(m: string) => { setMlBusy(false); setMsg('Auto-detect failed: ' + m); }}
            />
          )}
          {mlBusy && <Text style={s.hint}>Analyzing the photo on your phone...</Text>}
          {!!mlLabel && <Text style={s.hint}>Detected on device: {mlLabel}</Text>}
          <Btn title="Submit request" onPress={submit} />
        </>
      )}
      {!!msg && <Text style={s.hint}>{msg}</Text>}

      <TechDirectory />
      <RepairAssistant token={token} />
      <Text style={s.label}>{isTech ? 'Open requests' : 'My requests'}</Text>
      {items.length === 0 && <Text style={s.hint}>Nothing here yet</Text>}
      {items.map(r => (
        <View key={r.id} style={s.card}>
          <Text style={s.cardTitle}>
            {r.device_category}{r.brand ? ` · ${r.brand}` : ''}{r.model ? ` ${r.model}` : ''}
          </Text>
          <Text>{r.problem}</Text>
          {!!r.image_url && <Image source={{ uri: r.image_url }} style={s.photo} />}
          <Text style={s.hint}>Status: {r.status}</Text>

          {isTech && (
            <Btn light title={openId === r.id ? 'Close' : 'Send quote'} onPress={() => toggle(r.id)} />
          )}
          {!isTech && r.status === 'open' && (
            <Btn light title={openId === r.id ? 'Hide quotes' : 'View quotes'} onPress={() => toggle(r.id)} />
          )}

          {openId === r.id && isTech && (
            <QuoteForm requestId={r.id} token={token}
              onSent={() => { setOpenId(null); setMsg('Quote sent ✓'); }} />
          )}
          {openId === r.id && !isTech && (
            <QuotesPanel requestId={r.id} token={token}
              onBooked={() => { setOpenId(null); setMsg('Booked ✓'); load(page); }} />
          )}
        </View>
      ))}

      <View style={s.pager}>
        <Btn title="◀ Prev" light onPress={() => page > 1 && load(page - 1)} />
        <Text style={s.pageText}>Page {page} of {totalPages}</Text>
        <Btn title="Next ▶" light onPress={() => page < totalPages && load(page + 1)} />
      </View>

      <Btn title="Log out" onPress={onLogout} light />
    </ScrollView>
  );
}

export default function App() {
  const [screen, setScreen] = useState<'login' | 'register' | 'home'>('login');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        const t = await SecureStore.getItemAsync('token');
        const u = await SecureStore.getItemAsync('user');
        if (t && u) { setToken(t); setUser(JSON.parse(u)); setScreen('home'); }
      } catch {}
    })();
  }, []);

  const onLogin = async (t: string, u: any) => {
    await SecureStore.setItemAsync('token', t);
    await SecureStore.setItemAsync('user', JSON.stringify(u));
    setToken(t); setUser(u); setScreen('home');
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('token');
    await SecureStore.deleteItemAsync('user');
    setToken(null); setUser(null); setScreen('login');
  };

  if (screen === 'register') return <Register onDone={() => setScreen('login')} />;
  if (screen === 'home' && token && user)
    return <Home token={token} user={user} onLogout={logout} />;
  return <Login onLogin={onLogin} onRegister={() => setScreen('register')} />;
}

const s = StyleSheet.create({
  box: { padding: 24, paddingTop: 60, paddingBottom: 60 },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 16 },
  label: { fontSize: 16, fontWeight: '600', marginTop: 16, marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 8, padding: 10, marginBottom: 8 },
  pickerBox: { borderWidth: 1, borderColor: '#999', borderRadius: 8, marginBottom: 8 },
  hint: { color: '#555', marginBottom: 6 },
  err: { color: 'crimson', marginBottom: 8 },
  btn: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center', marginVertical: 6 },
  btnLight: { backgroundColor: '#e5e7eb' },
  btnText: { color: '#fff', fontWeight: '600' },
  btnTextLight: { color: '#111' },
  card: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, marginBottom: 8 },
  cardTitle: { fontWeight: 'bold', marginBottom: 4 },
  quote: { borderWidth: 1, borderColor: '#bbb', borderRadius: 8, padding: 10, marginBottom: 6 },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  pageText: { fontWeight: '600' },
  photo: { width: '100%', height: 180, borderRadius: 8, marginVertical: 6 },
});
