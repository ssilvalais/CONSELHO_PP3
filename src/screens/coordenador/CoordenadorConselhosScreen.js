import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { colors } from '../../theme/colors';
// AJUSTE: troque pela mesma linha do API_URL usada no CoordenadorProfessoresScreen
import { API_URL } from '../../config/api';

const MOTIVO = { FREQUENCIA: 'Frequência', NOTA: 'Nota', AMBOS: 'Frequência e nota' };
const STATUS = { PENDENTE: 'Pendente', APROVADO: 'Aprovado', REPROVADO: 'Não aprovado' };

const ABAS = [
  { key: 'PENDENTE', label: 'Pendentes' },
  { key: 'DECIDIDOS', label: 'Decididos' },
];

export default function CoordenadorConselhosScreen() {
  const { auth } = useAuth();
  const [aba, setAba] = useState('PENDENTE');
  const [periodoAberto, setPeriodoAberto] = useState(false);
  const [carregandoPeriodo, setCarregandoPeriodo] = useState(false);
  const [pedidos, setPedidos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [detalhe, setDetalhe] = useState(null);
  const [votos, setVotos] = useState({});
  const [salvando, setSalvando] = useState(false);

  const headers = {
    Authorization: `Bearer ${auth?.token}`,
    'Content-Type': 'application/json',
  };

    async function carregar() {
    setCarregando(true);
    try {
      const status = aba === 'PENDENTE' ? 'PENDENTE' : 'DECIDIDOS';
      const r = await fetch(`${API_URL}/coordenadores/conselhos?status=${status}`, { headers });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'Erro ao carregar.');
      setPedidos(dados);
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setCarregando(false);
    }
  }

  async function carregarPeriodoConselho() {
    setCarregandoPeriodo(true);

    try {
      const resposta = await fetch(
        `${API_URL}/coordenadores/periodo-conselho`,
        { headers },
      );
      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível consultar o período.");
      }

      setPeriodoAberto(Number(dados.aberto) === 1 || dados.aberto === true);
    } catch (erro) {
      Alert.alert("Erro", erro.message);
    } finally {
      setCarregandoPeriodo(false);
    }
  }

  async function alternarPeriodoConselho() {
    const novoEstado = !periodoAberto;

    Alert.alert(
      novoEstado ? "Abrir período?" : "Encerrar período?",
      novoEstado
        ? "Os alunos elegíveis poderão solicitar conselho."
        : "Os alunos não poderão enviar novos pedidos.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: novoEstado ? "Abrir período" : "Encerrar período",
          onPress: async () => {
            try {
              setCarregandoPeriodo(true);

              const resposta = await fetch(
                `${API_URL}/coordenadores/periodo-conselho`,
                {
                  method: "PUT",
                  headers,
                  body: JSON.stringify({ aberto: novoEstado }),
                },
              );
              const dados = await resposta.json();

              if (!resposta.ok) {
                throw new Error(dados.erro || "Não foi possível alterar o período.");
              }

              setPeriodoAberto(novoEstado);
              Alert.alert("Pronto", dados.mensagem);
            } catch (erro) {
              Alert.alert("Erro", erro.message);
            } finally {
              setCarregandoPeriodo(false);
            }
          },
        },
      ],
    );
  }

  useFocusEffect(
    useCallback(() => {
      carregar();
      carregarPeriodoConselho();
    }, [aba])
  );

  async function abrirPedido(id) {
    try {
      const r = await fetch(`${API_URL}/coordenadores/conselhos/${id}`, { headers });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'Erro ao abrir o pedido.');

      const inicial = {};
      dados.professores.forEach((p) => {
        if (p.voto) inicial[p.id] = p.voto;
      });
      setVotos(inicial);
      setDetalhe(dados);
    } catch (e) {
      Alert.alert('Erro', e.message);
    }
  }

  async function confirmarDecisao() {
    const lista = detalhe.professores.map((p) => ({ professor_id: p.id, voto: votos[p.id] }));

    if (lista.some((v) => !v.voto)) {
      Alert.alert('Votos incompletos', 'Marque o voto de todos os professores.');
      return;
    }

    setSalvando(true);
    try {
      const r = await fetch(`${API_URL}/coordenadores/conselhos/${detalhe.id}/decisao`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ votos: lista }),
      });
      const dados = await r.json();
      if (!r.ok) throw new Error(dados.erro || 'Erro ao registrar.');

      Alert.alert(
        dados.status === 'APROVADO' ? 'Aprovado' : 'Não aprovado',
        `Sim: ${dados.sim} | Não: ${dados.nao}`
      );
      setDetalhe(null);
      carregar();
    } catch (e) {
      Alert.alert('Erro', e.message);
    } finally {
      setSalvando(false);
    }
  }

    const pendente = detalhe?.status === 'PENDENTE';
    
  return (
    <SafeAreaView style={styles.tela} edges={['top']}>
      <Text style={styles.titulo}>Conselhos de classe</Text>

      <View style={styles.periodoCard}>
        <View style={{ flex: 1 }}>
          <Text style={styles.periodoTitulo}>Período de solicitações</Text>
          <Text
            style={[
              styles.periodoStatus,
              periodoAberto ? styles.periodoAberto : styles.periodoEncerrado,
            ]}
          >
            {periodoAberto ? "Aberto" : "Encerrado"}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.botaoPeriodo,
            periodoAberto && styles.botaoEncerrarPeriodo,
          ]}
          onPress={alternarPeriodoConselho}
          disabled={carregandoPeriodo}
        >
          <Text style={styles.textoBotaoPeriodo}>
            {carregandoPeriodo
              ? "Aguarde..."
              : periodoAberto
                ? "Encerrar"
                : "Abrir período"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.abas}>
        {ABAS.map((a) => (
          <TouchableOpacity
            key={a.key}
            style={[styles.aba, aba === a.key && styles.abaAtiva]}
            onPress={() => setAba(a.key)}
          >
            <Text style={[styles.textoAba, aba === a.key && styles.textoAbaAtiva]}>
              {a.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {carregando ? (
        <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />
      ) : (
        <FlatList
          data={pedidos}
          keyExtractor={(i) => String(i.id)}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          ListEmptyComponent={<Text style={styles.vazio}>Nenhuma disciplina fechada.</Text>}
          renderItem={({ item }) => (
             <TouchableOpacity style={styles.vazio} onPress={() => abrirPedido(item.id)}>
              <Text style={styles.nome}>{item.aluno}</Text>
              <Text style={styles.sub}>
                {item.disciplina} • {item.turma}
              </Text>
              <Text style={styles.sub}>Motivo: {MOTIVO[item.motivo]}</Text>
              <Text style={styles.status}>{STATUS[item.status]}</Text>
            </TouchableOpacity>
          )}
        />
      )}

      <Modal visible={!!detalhe} animationType="slide" onRequestClose={() => setDetalhe(null)}>
        <SafeAreaView style={styles.tela}>
          {detalhe ? (
            <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
              <Text style={styles.titulo}>{detalhe.aluno}</Text>
              <Text style={styles.sub}>Matrícula {detalhe.matricula}</Text>
              <Text style={styles.sub}>
                {detalhe.disciplina} • {detalhe.turma}
              </Text>
              <Text style={styles.sub}>Motivo: {MOTIVO[detalhe.motivo]}</Text>

              <View style={styles.caixaJustificativa}>
                <Text style={styles.rotuloJustificativa}>Justificativa do aluno</Text>
                <Text style={styles.textoJustificativa}>
                  {detalhe.justificativa?.trim() || "Nenhuma justificativa informada."}
                </Text>
              </View>

              <Text style={styles.secao}>Votos dos professores</Text>

              {detalhe.professores.map((p) => (
                <View key={p.id} style={styles.linhaVoto}>
                  <Text style={styles.nomeProf}>{p.nome_completo}</Text>
                  <View style={styles.botoesVoto}>
                    {['SIM', 'NAO'].map((v) => (
                      <TouchableOpacity
                        key={v}
                        disabled={!pendente}
                        style={[
                          styles.botaoVoto,
                          votos[p.id] === v &&
                          (v === 'SIM' ? styles.votoSim : styles.votoNao),
                        ]}
                        onPress={() => setVotos({ ...votos, [p.id]: v })}
                      >
                        <Text
                          style={[
                            styles.textoVoto,
                            votos[p.id] === v && { color: '#FFFFFF' },
                          ]}
                        >
                          {v === 'SIM' ? 'Sim' : 'Não'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}

              {pendente ? (
                <TouchableOpacity
                  style={styles.botaoPrincipal}
                  onPress={confirmarDecisao}
                  disabled={salvando}
                >
                  <Text style={styles.textoPrincipal}>
                    {salvando ? 'Salvando...' : 'Confirmar decisão'}
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.status}>Resultado: {STATUS[detalhe.status]}</Text>
              )}

              <TouchableOpacity onPress={() => setDetalhe(null)}>
                <Text style={styles.fechar}>Fechar</Text>
              </TouchableOpacity>
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  tela: { flex: 1, backgroundColor: '#F5F6FA' },
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#1F2937', padding: 16, paddingBottom: 4 },
  abas: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginTop: 8 },
  aba: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
  },
  abaAtiva: { backgroundColor: colors.primary },
  textoAba: { fontWeight: 'bold', color: '#374151', fontSize: 13 },
  textoAbaAtiva: { color: '#FFFFFF' },
  vazio: { textAlign: 'center', color: '#6B7280', marginTop: 30 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 14, gap: 3 },
  nome: { fontSize: 16, fontWeight: 'bold', color: '#1F2937' },
  sub: { color: '#4B5563', fontSize: 13 },
  status: { fontWeight: 'bold', color: colors.primary, marginTop: 4 },
  secao: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', marginTop: 8 },
  linhaVoto: {
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  nomeProf: { flex: 1, color: '#1F2937', fontWeight: '600' },
  botoesVoto: { flexDirection: 'row', gap: 6 },
  botaoVoto: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  votoSim: { backgroundColor: '#2E9E5B' },
  votoNao: { backgroundColor: '#D9534F' },
  textoVoto: { fontWeight: 'bold', color: '#374151' },
  botaoPrincipal: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 8,
  },
  textoPrincipal: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 15 },
  botaoReabrirCard: {
    borderWidth: 1,
    borderColor: '#D9534F',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  textoReabrirCard: { color: '#D9534F', fontWeight: 'bold' },
  fechar: { textAlign: 'center', color: '#6B7280', marginTop: 8, fontWeight: 'bold' },
  periodoCard: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 10,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },
  periodoTitulo: {
    color: "#1F2937",
    fontWeight: "bold",
    fontSize: 14,
  },
  periodoStatus: {
    marginTop: 4,
    fontWeight: "bold",
  },
  periodoAberto: {
    color: "#238636",
  },
  periodoEncerrado: {
    color: "#D9534F",
  },
  botaoPeriodo: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  botaoEncerrarPeriodo: {
    backgroundColor: "#D9534F",
  },
  textoBotaoPeriodo: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  caixaJustificativa: {
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
  },
  rotuloJustificativa: {
    color: "#1F2937",
    fontWeight: "bold",
    marginBottom: 6,
  },
  textoJustificativa: {
    color: "#4B5563",
    lineHeight: 20,
  },
});