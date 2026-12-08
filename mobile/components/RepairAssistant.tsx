import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import tw from 'twrnc';

const API = 'http://192.168.0.140:5000';
const SUGGESTIONS = [
  'My phone will not charge',
  'Laptop is overheating',
  'Cracked screen: repair or replace?',
];

type Msg = { role: 'user' | 'model'; text: string };

export default function RepairAssistant({ token }: { token: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const send = async (text?: string) => {
    const q = (text ?? input).trim();
    if (!q || loading) return;
    const next: Msg[] = [...msgs, { role: 'user', text: q }];
    setMsgs(next);
    setInput('');
    setLoading(true);
    setErr('');
    try {
      const res = await fetch(`${API}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ messages: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Assistant error');
      setMsgs([...next, { role: 'model', text: data.reply }]);
    } catch (e: any) {
      setErr(e.message || 'Cannot reach server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={tw`my-3 p-3 bg-white border border-gray-200 rounded-xl`}>
      <View style={tw`flex-row items-center mb-2`}>
        <Text style={tw`text-xl font-bold mr-2`}>Repair Assistant</Text>
        <Text style={tw`bg-purple-600 text-white text-xs px-2 py-1 rounded-full`}>AI</Text>
      </View>

      {msgs.length === 0 && (
        <View style={tw`flex-row flex-wrap mb-2`}>
          {SUGGESTIONS.map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => send(s)}
              style={tw`bg-gray-100 rounded-full px-3 py-2 mr-2 mb-2`}
            >
              <Text style={tw`text-xs`}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {msgs.map((m, i) => (
        <View
          key={i}
          style={tw.style(
            'p-2 rounded-lg mb-2 max-w-11/12',
            m.role === 'user' ? 'bg-blue-600 self-end' : 'bg-gray-100 self-start'
          )}
        >
          <Text style={tw.style(m.role === 'user' ? 'text-white' : 'text-gray-900')}>{m.text}</Text>
        </View>
      ))}

      {loading && (
        <View style={tw`flex-row items-center my-2`}>
          <ActivityIndicator />
          <Text style={tw`ml-2 text-gray-500 text-xs`}>Thinking...</Text>
        </View>
      )}
      {!!err && <Text style={tw`text-red-600 mb-2`}>{err}</Text>}

      <View style={tw`flex-row items-center`}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Describe your device problem"
          onSubmitEditing={() => send()}
          style={tw`flex-1 border border-gray-300 rounded-lg p-2 mr-2`}
        />
        <TouchableOpacity onPress={() => send()} style={tw`bg-blue-600 rounded-lg px-4 py-3`}>
          <Text style={tw`text-white font-bold`}>Send</Text>
        </TouchableOpacity>
      </View>

      {msgs.length > 0 && (
        <TouchableOpacity onPress={() => setMsgs([])} style={tw`mt-2`}>
          <Text style={tw`text-gray-500 text-xs`}>Clear chat</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
