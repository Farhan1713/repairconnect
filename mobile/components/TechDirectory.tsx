import { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import tw from 'twrnc';
import StarRating from './StarRating';
import FadeInCard from './FadeInCard';

const API = 'http://192.168.0.140:5000';
const LIMIT = 3;

const QUERY = `
  query Techs($page: Int, $limit: Int, $search: String) {
    technicians(page: $page, limit: $limit, search: $search) {
      total
      totalPages
      page
      data {
        id
        shopName
        skills
        address
        avgRating
        reviews { rating comment }
      }
    }
  }
`;

type Review = { rating: number; comment: string | null };
type Tech = {
  id: string;
  shopName: string;
  skills: string | null;
  address: string | null;
  avgRating: number;
  reviews: Review[];
};

export default function TechDirectory() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [techs, setTechs] = useState<Tech[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [err, setErr] = useState('');

  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/graphql`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: QUERY, variables: { page, limit: LIMIT, search } }),
        });
        const json = await res.json();
        if (json.errors) throw new Error(json.errors[0].message);
        const t = json.data.technicians;
        setTechs(t.data);
        setTotal(t.total);
        setTotalPages(Math.max(t.totalPages, 1));
        setErr('');
      } catch (e: any) {
        setErr(e.message || 'Cannot reach server');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search]);

  return (
    <View style={tw`my-3`}>
      <View style={tw`flex-row items-center mb-2`}>
        <Text style={tw`text-xl font-bold mr-2`}>Technicians</Text>
        <Text style={tw`bg-blue-600 text-white text-xs px-2 py-1 rounded-full`}>
          GraphQL + Tailwind
        </Text>
      </View>

      <TextInput
        placeholder="Search by shop or skill"
        value={search}
        onChangeText={(v) => {
          setSearch(v);
          setPage(1);
        }}
        style={tw`border border-gray-300 rounded-lg p-3 mb-2 bg-white`}
      />

      {!!err && <Text style={tw`text-red-600`}>{err}</Text>}
      {!err && techs.length === 0 && <Text style={tw`text-gray-500`}>No technicians found</Text>}

      {techs.map((t, i) => (
        <FadeInCard key={t.id} index={i}>
          <View style={tw`border border-gray-200 rounded-xl p-3 mb-2 bg-white shadow-sm`}>
            <Text style={tw`font-bold text-base`}>{t.shopName}</Text>
            <Text style={tw`text-gray-600`}>{t.skills || 'No skills listed'}</Text>
            {!!t.address && <Text style={tw`text-gray-500 text-xs`}>{t.address}</Text>}
            <StarRating key={`${t.id}-${t.avgRating}`} value={t.avgRating} readOnly size={20} />
            {t.reviews.slice(0, 2).map((r, j) => (
              <Text key={j} style={tw`text-xs text-gray-700 mt-1`}>
                {`★${r.rating} ${r.comment || ''}`}
              </Text>
            ))}
          </View>
        </FadeInCard>
      ))}

      <View style={tw`flex-row justify-between items-center mt-1`}>
        <TouchableOpacity
          disabled={page <= 1}
          onPress={() => setPage(page - 1)}
          style={tw.style('px-3 py-2 bg-gray-200 rounded-lg', page <= 1 && 'opacity-40')}
        >
          <Text>◀ Prev</Text>
        </TouchableOpacity>
        <Text style={tw`text-gray-700`}>{`Page ${page} of ${totalPages} · ${total} total`}</Text>
        <TouchableOpacity
          disabled={page >= totalPages}
          onPress={() => setPage(page + 1)}
          style={tw.style('px-3 py-2 bg-gray-200 rounded-lg', page >= totalPages && 'opacity-40')}
        >
          <Text>Next ▶</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
