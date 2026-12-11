import React, { useCallback, useState } from "react";
import {View,Text,StyleSheet,ActivityIndicator,TouchableOpacity,Alert,ScrollView,} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { colors } from "../../theme/colors";
import { API_URL } from "../../config/api";
import { useAuth } from "../../context/AuthContext";

function formatarData(data) {
  if (!data) return "—";
  const [ano, mes, dia] = String(data).slice(0, 10).split("-");
  return `${dia}/${mes}/${ano}`;
}

export default function AlunoPerfilScreen() {
  const { auth, sair } = useAuth();
  const [perfil, setPerfil] = useState(null);
  const [carregando, setCarregando] = useState(true);

  const carregar = useCallback(async () => {
    try {
      setCarregando(true);
      const resposta = await fetch(`${API_URL}/alunos/perfil`, {
        headers: { Authorization: `Bearer ${auth?.token}` },
      });
      const texto = await resposta.text();
      const dados = texto ? JSON.parse(texto) : {};

      if (!resposta.ok) {
        throw new Error(dados.erro || "Não foi possível carregar o perfil.");
      }
      setPerfil(dados);
    } catch (erro) {
      Alert.alert("Erro", erro.message);
    } finally {
      setCarregando(false);
    }
  }, [auth?.token]);

  useFocusEffect(
    useCallback(() => {
      carregar();
    }, [carregar]),
  );

  function confirmarSaida() {
    Alert.alert("Sair", "Deseja sair da sua conta?", [
      { text: "Cancelar", style: "cancel" },
      { text: "Sair", style: "destructive", onPress: () => sair() },
    ]);
  }

  if (carregando) {
    return (
      <View style={styles.centralizado}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const linhas = perfil
    ? [
        ["Matrícula", perfil.matricula],
        [
          "Turma",
          perfil.turma_ano ? `${perfil.turma_ano}º Ano ${perfil.turma_letra}` : "—",
        ],
        ["Data de nascimento", formatarData(perfil.data_nascimento)],
      ]
    : [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 40 }}
    >
      <View style={styles.avatar}>
        <Ionicons name="person" size={48} color="#FFFFFF" />
      </View>

      <Text style={styles.nome}>{perfil?.nome_completo}</Text>
      <Text style={styles.tipo}>Aluno</Text>

      <View style={styles.card}>
        {linhas.map(([rotulo, valor], indice) => (
          <View
            key={rotulo}
            style={[styles.linha, indice > 0 && styles.linhaBorda]}
          >
            <Text style={styles.rotulo}>{rotulo}</Text>
            <Text style={styles.valor}>{valor}</Text>
          </View>
        ))}
      </View>

      <TouchableOpacity
        style={styles.botaoSair}
        onPress={confirmarSaida}
        activeOpacity={0.75}
      >
        <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
        <Text style={styles.textoSair}>Sair</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: 20 },
  centralizado: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.background,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginTop: 12,
  },
  nome: {
    fontSize: 20,
    fontWeight: "bold",
    color: colors.primary,
    textAlign: "center",
    marginTop: 12,
  },
  tipo: {
    color: colors.text,
    textAlign: "center",
    marginBottom: 20,
  },
  card: {
    backgroundColor: colors.card || "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 16,
    elevation: 2,
  },
  linha: { paddingVertical: 12 },
  linhaBorda: { borderTopWidth: 1, borderTopColor: "#E5E7EB" },
  rotulo: { fontSize: 12, color: colors.text, opacity: 0.7 },
  valor: { fontSize: 16, fontWeight: "600", color: colors.text, marginTop: 2 },
  botaoSair: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#D9534F",
    padding: 14,
    borderRadius: 12,
    marginTop: 24,
  },
  textoSair: { color: "#FFFFFF", fontWeight: "bold", fontSize: 16 },
});