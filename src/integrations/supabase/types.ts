export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      convites: {
        Row: {
          convidado_por: string | null
          created_at: string
          email: string
          expira_em: string
          id: string
          jogador_id: string | null
          pelada_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["convite_status"]
          time_id: string | null
          token: string
        }
        Insert: {
          convidado_por?: string | null
          created_at?: string
          email: string
          expira_em?: string
          id?: string
          jogador_id?: string | null
          pelada_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["convite_status"]
          time_id?: string | null
          token?: string
        }
        Update: {
          convidado_por?: string | null
          created_at?: string
          email?: string
          expira_em?: string
          id?: string
          jogador_id?: string | null
          pelada_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["convite_status"]
          time_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "convites_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_artilheiros"
            referencedColumns: ["jogador_id"]
          },
          {
            foreignKeyName: "convites_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "convites_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
        ]
      }
      jogadores: {
        Row: {
          apelido: string | null
          ativo: boolean
          created_at: string
          foto_url: string | null
          id: string
          nivel: number
          nome: string
          pelada_id: string
          posicao: string | null
          time_id: string | null
          user_id: string | null
        }
        Insert: {
          apelido?: string | null
          ativo?: boolean
          created_at?: string
          foto_url?: string | null
          id?: string
          nivel?: number
          nome: string
          pelada_id: string
          posicao?: string | null
          time_id?: string | null
          user_id?: string | null
        }
        Update: {
          apelido?: string | null
          ativo?: boolean
          created_at?: string
          foto_url?: string | null
          id?: string
          nivel?: number
          nome?: string
          pelada_id?: string
          posicao?: string | null
          time_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jogadores_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogadores_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogadores_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
        ]
      }
      pagamentos: {
        Row: {
          created_at: string
          id: string
          jogador_id: string
          pago_em: string | null
          pelada_id: string
          referencia: string
          status: Database["public"]["Enums"]["pagamento_status"]
          valor: number
        }
        Insert: {
          created_at?: string
          id?: string
          jogador_id: string
          pago_em?: string | null
          pelada_id: string
          referencia: string
          status?: Database["public"]["Enums"]["pagamento_status"]
          valor: number
        }
        Update: {
          created_at?: string
          id?: string
          jogador_id?: string
          pago_em?: string | null
          pelada_id?: string
          referencia?: string
          status?: Database["public"]["Enums"]["pagamento_status"]
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "pagamentos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pagamentos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_artilheiros"
            referencedColumns: ["jogador_id"]
          },
          {
            foreignKeyName: "pagamentos_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
        ]
      }
      partida_eventos: {
        Row: {
          created_at: string
          id: string
          jogador_id: string
          minuto: number | null
          partida_id: string
          time_id: string
          tipo: Database["public"]["Enums"]["evento_tipo"]
        }
        Insert: {
          created_at?: string
          id?: string
          jogador_id: string
          minuto?: number | null
          partida_id: string
          time_id: string
          tipo: Database["public"]["Enums"]["evento_tipo"]
        }
        Update: {
          created_at?: string
          id?: string
          jogador_id?: string
          minuto?: number | null
          partida_id?: string
          time_id?: string
          tipo?: Database["public"]["Enums"]["evento_tipo"]
        }
        Relationships: [
          {
            foreignKeyName: "partida_eventos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partida_eventos_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_artilheiros"
            referencedColumns: ["jogador_id"]
          },
          {
            foreignKeyName: "partida_eventos_partida_id_fkey"
            columns: ["partida_id"]
            isOneToOne: false
            referencedRelation: "partidas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partida_eventos_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partida_eventos_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
        ]
      }
      partidas: {
        Row: {
          created_at: string
          created_by: string | null
          data: string
          finalizada: boolean
          gols_a: number
          gols_b: number
          id: string
          pelada_id: string
          rodada_id: string | null
          time_a_id: string
          time_b_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          data?: string
          finalizada?: boolean
          gols_a?: number
          gols_b?: number
          id?: string
          pelada_id: string
          rodada_id?: string | null
          time_a_id: string
          time_b_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          data?: string
          finalizada?: boolean
          gols_a?: number
          gols_b?: number
          id?: string
          pelada_id?: string
          rodada_id?: string | null
          time_a_id?: string
          time_b_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partidas_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partidas_rodada_id_fkey"
            columns: ["rodada_id"]
            isOneToOne: false
            referencedRelation: "rodadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partidas_time_a_id_fkey"
            columns: ["time_a_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partidas_time_a_id_fkey"
            columns: ["time_a_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
          {
            foreignKeyName: "partidas_time_b_id_fkey"
            columns: ["time_b_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partidas_time_b_id_fkey"
            columns: ["time_b_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
        ]
      }
      player_stats: {
        Row: {
          assists: number
          games_played: number
          goals: number
          id: string
          losses: number
          pelada_id: string
          rating: number
          updated_at: string
          user_id: string
          wins: number
        }
        Insert: {
          assists?: number
          games_played?: number
          goals?: number
          id?: string
          losses?: number
          pelada_id: string
          rating?: number
          updated_at?: string
          user_id: string
          wins?: number
        }
        Update: {
          assists?: number
          games_played?: number
          goals?: number
          id?: string
          losses?: number
          pelada_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
          wins?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_stats_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_stats_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      peladas: {
        Row: {
          ativa: boolean
          ceo_id: string
          created_at: string
          descricao: string | null
          dia_semana: string | null
          horario: string | null
          id: string
          jogadores_por_time: number
          local: string | null
          modo: Database["public"]["Enums"]["pelada_modo"]
          nome: string
          numero_times: number
          periodicidade_cobranca: string
          updated_at: string
          valor_mensal: number | null
        }
        Insert: {
          ativa?: boolean
          ceo_id: string
          created_at?: string
          descricao?: string | null
          dia_semana?: string | null
          horario?: string | null
          id?: string
          jogadores_por_time?: number
          local?: string | null
          modo?: Database["public"]["Enums"]["pelada_modo"]
          nome: string
          numero_times?: number
          periodicidade_cobranca?: string
          updated_at?: string
          valor_mensal?: number | null
        }
        Update: {
          ativa?: boolean
          ceo_id?: string
          created_at?: string
          descricao?: string | null
          dia_semana?: string | null
          horario?: string | null
          id?: string
          jogadores_por_time?: number
          local?: string | null
          modo?: Database["public"]["Enums"]["pelada_modo"]
          nome?: string
          numero_times?: number
          periodicidade_cobranca?: string
          updated_at?: string
          valor_mensal?: number | null
        }
        Relationships: []
      }
      presencas: {
        Row: {
          confirmado: boolean
          created_at: string
          id: string
          jogador_id: string
          rodada_id: string
        }
        Insert: {
          confirmado?: boolean
          created_at?: string
          id?: string
          jogador_id: string
          rodada_id: string
        }
        Update: {
          confirmado?: boolean
          created_at?: string
          id?: string
          jogador_id?: string
          rodada_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "presencas_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "jogadores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presencas_jogador_id_fkey"
            columns: ["jogador_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_artilheiros"
            referencedColumns: ["jogador_id"]
          },
          {
            foreignKeyName: "presencas_rodada_id_fkey"
            columns: ["rodada_id"]
            isOneToOne: false
            referencedRelation: "rodadas"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          telefone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id: string
          nome: string
          telefone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          telefone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      rodadas: {
        Row: {
          created_at: string
          data: string
          encerrada: boolean
          id: string
          numero: number | null
          observacoes: string | null
          pelada_id: string
        }
        Insert: {
          created_at?: string
          data: string
          encerrada?: boolean
          id?: string
          numero?: number | null
          observacoes?: string | null
          pelada_id: string
        }
        Update: {
          created_at?: string
          data?: string
          encerrada?: boolean
          id?: string
          numero?: number | null
          observacoes?: string | null
          pelada_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rodadas_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
        ]
      }
      times: {
        Row: {
          admin_user_id: string | null
          cor: string | null
          created_at: string
          escudo_url: string | null
          id: string
          nome: string
          pelada_id: string
        }
        Insert: {
          admin_user_id?: string | null
          cor?: string | null
          created_at?: string
          escudo_url?: string | null
          id?: string
          nome: string
          pelada_id: string
        }
        Update: {
          admin_user_id?: string | null
          cor?: string | null
          created_at?: string
          escudo_url?: string | null
          id?: string
          nome?: string
          pelada_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "times_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          pelada_id: string | null
          role: Database["public"]["Enums"]["app_role"]
          time_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          pelada_id?: string | null
          role: Database["public"]["Enums"]["app_role"]
          time_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          pelada_id?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          time_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
        ]
      }
    }
    Views: {
      vw_ranking_artilheiros: {
        Row: {
          assistencias: number | null
          foto_url: string | null
          gols: number | null
          jogador_id: string | null
          jogos: number | null
          nome: string | null
          pelada_id: string | null
          time_cor: string | null
          time_id: string | null
          time_nome: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jogadores_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogadores_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "times"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogadores_time_id_fkey"
            columns: ["time_id"]
            isOneToOne: false
            referencedRelation: "vw_ranking_times"
            referencedColumns: ["time_id"]
          },
        ]
      }
      vw_ranking_times: {
        Row: {
          cor: string | null
          derrotas: number | null
          empates: number | null
          escudo_url: string | null
          gols_contra: number | null
          gols_pro: number | null
          jogos: number | null
          nome: string | null
          pelada_id: string | null
          pontos: number | null
          saldo: number | null
          time_id: string | null
          vitorias: number | null
        }
        Relationships: [
          {
            foreignKeyName: "times_pelada_id_fkey"
            columns: ["pelada_id"]
            isOneToOne: false
            referencedRelation: "peladas"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_of_pelada: {
        Args: { _pelada_id: string; _user_id: string }
        Returns: boolean
      }
      is_admin_of_time: {
        Args: { _time_id: string; _user_id: string }
        Returns: boolean
      }
      is_ceo: { Args: { _user_id: string }; Returns: boolean }
      is_member_of_pelada: {
        Args: { _pelada_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "ceo" | "admin_time" | "jogador"
      convite_status: "pendente" | "aceito" | "expirado" | "cancelado"
      evento_tipo:
        | "gol"
        | "assistencia"
        | "gol_contra"
        | "cartao_amarelo"
        | "cartao_vermelho"
      pagamento_status: "pendente" | "pago" | "atrasado" | "isento"
      pelada_modo: "times_fixos" | "sorteio_misto" | "hibrido"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["ceo", "admin_time", "jogador"],
      convite_status: ["pendente", "aceito", "expirado", "cancelado"],
      evento_tipo: [
        "gol",
        "assistencia",
        "gol_contra",
        "cartao_amarelo",
        "cartao_vermelho",
      ],
      pagamento_status: ["pendente", "pago", "atrasado", "isento"],
      pelada_modo: ["times_fixos", "sorteio_misto", "hibrido"],
    },
  },
} as const
