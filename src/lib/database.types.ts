export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      config: {
        Row: {
          bloqueo_codigo_minutos: number;
          comision: number;
          credito_referido: number;
          dias_para_pagar: number;
          id: boolean;
          intentos_codigo_max: number;
          membresia_anual: number;
          membresia_mensual: number;
          minutos_apartado: number;
          referidos_activos: boolean;
          referidos_requieren_telefono: boolean;
          salvao_pago_movil_banco: string | null;
          salvao_pago_movil_rif: string | null;
          salvao_pago_movil_telefono: string | null;
          salvao_titular: string | null;
          salvao_zelle_correo: string | null;
          soporte_whatsapp: string | null;
          terminos_version: string;
        };
        ComputedFields: never;
        Insert: {
          bloqueo_codigo_minutos?: number;
          comision?: number;
          credito_referido?: number;
          dias_para_pagar?: number;
          id?: boolean;
          intentos_codigo_max?: number;
          membresia_anual?: number;
          membresia_mensual?: number;
          minutos_apartado?: number;
          referidos_activos?: boolean;
          referidos_requieren_telefono?: boolean;
          salvao_pago_movil_banco?: string | null;
          salvao_pago_movil_rif?: string | null;
          salvao_pago_movil_telefono?: string | null;
          salvao_titular?: string | null;
          salvao_zelle_correo?: string | null;
          soporte_whatsapp?: string | null;
          terminos_version?: string;
        };
        Update: {
          bloqueo_codigo_minutos?: number;
          comision?: number;
          credito_referido?: number;
          dias_para_pagar?: number;
          id?: boolean;
          intentos_codigo_max?: number;
          membresia_anual?: number;
          membresia_mensual?: number;
          minutos_apartado?: number;
          referidos_activos?: boolean;
          referidos_requieren_telefono?: boolean;
          salvao_pago_movil_banco?: string | null;
          salvao_pago_movil_rif?: string | null;
          salvao_pago_movil_telefono?: string | null;
          salvao_titular?: string | null;
          salvao_zelle_correo?: string | null;
          soporte_whatsapp?: string | null;
          terminos_version?: string;
        };
        Relationships: [];
      };
      creditos: {
        Row: {
          creado_en: string;
          id: string;
          monto: number;
          motivo: string;
          orden_uso: string | null;
          referido_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          id?: string;
          monto: number;
          motivo: string;
          orden_uso?: string | null;
          referido_id?: string | null;
          user_id: string;
        };
        Update: {
          creado_en?: string;
          id?: string;
          monto?: number;
          motivo?: string;
          orden_uso?: string | null;
          referido_id?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "creditos_orden_uso_fkey";
            columns: ["orden_uso"];
            isOneToOne: false;
            referencedRelation: "ordenes";
            referencedColumns: ["id"];
          },
        ];
      };
      estados_cuenta: {
        Row: {
          cajas: number;
          comision: number;
          creditos: number;
          desde: string;
          estado: Database["public"]["Enums"]["estado_cuenta_estado"];
          hasta: string;
          id: string;
          local_id: string;
          membresia: number;
          pagado_en: string | null;
          pago_metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          pago_referencia: string | null;
          pago_reportado_en: string | null;
          total: number;
          vence: string | null;
          vendido: number;
        };
        ComputedFields: never;
        Insert: {
          cajas?: number;
          comision?: number;
          creditos?: number;
          desde: string;
          estado?: Database["public"]["Enums"]["estado_cuenta_estado"];
          hasta: string;
          id?: string;
          local_id: string;
          membresia?: number;
          pagado_en?: string | null;
          pago_metodo?: Database["public"]["Enums"]["metodo_pago"] | null;
          pago_referencia?: string | null;
          pago_reportado_en?: string | null;
          total?: number;
          vence?: string | null;
          vendido?: number;
        };
        Update: {
          cajas?: number;
          comision?: number;
          creditos?: number;
          desde?: string;
          estado?: Database["public"]["Enums"]["estado_cuenta_estado"];
          hasta?: string;
          id?: string;
          local_id?: string;
          membresia?: number;
          pagado_en?: string | null;
          pago_metodo?: Database["public"]["Enums"]["metodo_pago"] | null;
          pago_referencia?: string | null;
          pago_reportado_en?: string | null;
          total?: number;
          vence?: string | null;
          vendido?: number;
        };
        Relationships: [
          {
            foreignKeyName: "estados_cuenta_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "estados_cuenta_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
        ];
      };
      favoritos: {
        Row: {
          creado_en: string;
          local_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          creado_en?: string;
          local_id: string;
          user_id: string;
        };
        Update: {
          creado_en?: string;
          local_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favoritos_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "favoritos_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
        ];
      };
      intentos_codigo: {
        Row: {
          codigo: string;
          en: string;
          exito: boolean;
          id: number;
          local_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          codigo: string;
          en?: string;
          exito: boolean;
          id?: never;
          local_id: string;
          user_id: string;
        };
        Update: {
          codigo?: string;
          en?: string;
          exito?: boolean;
          id?: never;
          local_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "intentos_codigo_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "intentos_codigo_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
        ];
      };
      local_miembros: {
        Row: {
          local_id: string;
          rol: Database["public"]["Enums"]["rol_local"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          local_id: string;
          rol?: Database["public"]["Enums"]["rol_local"];
          user_id: string;
        };
        Update: {
          local_id?: string;
          rol?: Database["public"]["Enums"]["rol_local"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "local_miembros_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "local_miembros_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
        ];
      };
      locales: {
        Row: {
          categoria: string;
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          direccion: string;
          estado: Database["public"]["Enums"]["estado_local"];
          foto_url: string | null;
          logo_url: string | null;
          horario: string | null;
          id: string;
          lat: number | null;
          lng: number | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          pago_movil_banco: string | null;
          pago_movil_rif: string | null;
          pago_movil_telefono: string | null;
          tipo: string;
          titular: string | null;
          whatsapp: string | null;
          zelle_correo: string | null;
          zona: string;
        };
        ComputedFields: never;
        Insert: {
          categoria: string;
          ciclo_cobro?: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en?: string;
          direccion: string;
          estado?: Database["public"]["Enums"]["estado_local"];
          foto_url?: string | null;
          logo_url?: string | null;
          horario?: string | null;
          id?: string;
          lat?: number | null;
          lng?: number | null;
          membresia?: Database["public"]["Enums"]["membresia"];
          nombre: string;
          pago_movil_banco?: string | null;
          pago_movil_rif?: string | null;
          pago_movil_telefono?: string | null;
          tipo: string;
          titular?: string | null;
          whatsapp?: string | null;
          zelle_correo?: string | null;
          zona: string;
        };
        Update: {
          categoria?: string;
          ciclo_cobro?: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en?: string;
          direccion?: string;
          estado?: Database["public"]["Enums"]["estado_local"];
          foto_url?: string | null;
          logo_url?: string | null;
          horario?: string | null;
          id?: string;
          lat?: number | null;
          lng?: number | null;
          membresia?: Database["public"]["Enums"]["membresia"];
          nombre?: string;
          pago_movil_banco?: string | null;
          pago_movil_rif?: string | null;
          pago_movil_telefono?: string | null;
          tipo?: string;
          titular?: string | null;
          whatsapp?: string | null;
          zelle_correo?: string | null;
          zona?: string;
        };
        Relationships: [];
      };
      ordenes: {
        Row: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en: string | null;
          cliente_id: string | null;
          codigo_retiro: string | null;
          creado_en: string;
          credito_usado: number;
          entregada_en: string | null;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          local_id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          numero: number;
          pagada_en: string | null;
          pago_reportado_en: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
          _liberar_orden: undefined | null;
        };
        ComputedFields: "_liberar_orden";
        Insert: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en?: string | null;
          cliente_id?: string | null;
          codigo_retiro?: string | null;
          creado_en?: string;
          credito_usado?: number;
          entregada_en?: string | null;
          estado?: Database["public"]["Enums"]["estado_orden"];
          id?: string;
          local_id: string;
          metodo?: Database["public"]["Enums"]["metodo_pago"] | null;
          numero?: never;
          pagada_en?: string | null;
          pago_reportado_en?: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia?: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        };
        Update: {
          apartada_hasta?: string;
          cantidad?: number;
          cerrada_en?: string | null;
          cliente_id?: string | null;
          codigo_retiro?: string | null;
          creado_en?: string;
          credito_usado?: number;
          entregada_en?: string | null;
          estado?: Database["public"]["Enums"]["estado_orden"];
          id?: string;
          local_id?: string;
          metodo?: Database["public"]["Enums"]["metodo_pago"] | null;
          numero?: never;
          pagada_en?: string | null;
          pago_reportado_en?: string | null;
          precio_unitario?: number;
          publicacion_id?: string;
          referencia?: string | null;
          subtotal?: number;
          tasa_bcv?: number;
          tasa_fecha?: string;
          total?: number;
          total_bs?: number;
        };
        Relationships: [
          {
            foreignKeyName: "ordenes_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ordenes_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ordenes_publicacion_id_fkey";
            columns: ["publicacion_id"];
            isOneToOne: false;
            referencedRelation: "publicaciones";
            referencedColumns: ["id"];
          },
        ];
      };
      perfiles: {
        Row: {
          avatar: string;
          avatar_color: string;
          codigo_referido: string;
          creado_en: string;
          motivo_suspension: string | null;
          suspendido_en: string | null;
          es_admin: boolean;
          id: string;
          nombre: string | null;
          referido_por: string | null;
          telefono: string | null;
          telefono_verificado: boolean;
          terminos_aceptados_en: string | null;
          terminos_version: string | null;
        };
        ComputedFields: never;
        Insert: {
          avatar?: string;
          avatar_color?: string;
          codigo_referido?: string;
          creado_en?: string;
          motivo_suspension?: string | null;
          suspendido_en?: string | null;
          es_admin?: boolean;
          id: string;
          nombre?: string | null;
          referido_por?: string | null;
          telefono?: string | null;
          telefono_verificado?: boolean;
          terminos_aceptados_en?: string | null;
          terminos_version?: string | null;
        };
        Update: {
          avatar?: string;
          avatar_color?: string;
          codigo_referido?: string;
          creado_en?: string;
          motivo_suspension?: string | null;
          suspendido_en?: string | null;
          es_admin?: boolean;
          id?: string;
          nombre?: string | null;
          referido_por?: string | null;
          telefono?: string | null;
          telefono_verificado?: boolean;
          terminos_aceptados_en?: string | null;
          terminos_version?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "perfiles_referido_por_fkey";
            columns: ["referido_por"];
            isOneToOne: false;
            referencedRelation: "perfiles";
            referencedColumns: ["id"];
          },
        ];
      };
      plantillas: {
        Row: {
          activa: boolean;
          creado_en: string;
          descripcion: string;
          fin: string;
          id: string;
          inicio: string;
          local_id: string;
          nombre: string;
          precio: number;
          precio_vitrina: number;
        };
        ComputedFields: never;
        Insert: {
          activa?: boolean;
          creado_en?: string;
          descripcion?: string;
          fin: string;
          id?: string;
          inicio: string;
          local_id: string;
          nombre: string;
          precio: number;
          precio_vitrina: number;
        };
        Update: {
          activa?: boolean;
          creado_en?: string;
          descripcion?: string;
          fin?: string;
          id?: string;
          inicio?: string;
          local_id?: string;
          nombre?: string;
          precio?: number;
          precio_vitrina?: number;
        };
        Relationships: [
          {
            foreignKeyName: "plantillas_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plantillas_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
        ];
      };
      publicaciones: {
        Row: {
          cancelada: boolean;
          cantidad: number;
          creado_en: string;
          descripcion: string;
          fecha: string;
          id: string;
          local_id: string;
          nombre: string;
          plantilla_id: string;
          precio: number;
          precio_vitrina: number;
          reservadas: number;
          retiro_fin: string;
          retiro_inicio: string;
        };
        ComputedFields: never;
        Insert: {
          cancelada?: boolean;
          cantidad: number;
          creado_en?: string;
          descripcion: string;
          fecha: string;
          id?: string;
          local_id: string;
          nombre: string;
          plantilla_id: string;
          precio: number;
          precio_vitrina: number;
          reservadas?: number;
          retiro_fin: string;
          retiro_inicio: string;
        };
        Update: {
          cancelada?: boolean;
          cantidad?: number;
          creado_en?: string;
          descripcion?: string;
          fecha?: string;
          id?: string;
          local_id?: string;
          nombre?: string;
          plantilla_id?: string;
          precio?: number;
          precio_vitrina?: number;
          reservadas?: number;
          retiro_fin?: string;
          retiro_inicio?: string;
        };
        Relationships: [
          {
            foreignKeyName: "publicaciones_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publicaciones_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "publicaciones_plantilla_id_fkey";
            columns: ["plantilla_id"];
            isOneToOne: false;
            referencedRelation: "plantillas";
            referencedColumns: ["id"];
          },
        ];
      };
      reportes: {
        Row: {
          cliente_id: string;
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_reporte"];
          foto_path: string | null;
          id: string;
          local_id: string;
          motivo: string;
          orden_id: string;
          resuelto_en: string | null;
          texto: string | null;
        };
        ComputedFields: never;
        Insert: {
          cliente_id: string;
          creado_en?: string;
          estado?: Database["public"]["Enums"]["estado_reporte"];
          foto_path?: string | null;
          id?: string;
          local_id: string;
          motivo: string;
          orden_id: string;
          resuelto_en?: string | null;
          texto?: string | null;
        };
        Update: {
          cliente_id?: string;
          creado_en?: string;
          estado?: Database["public"]["Enums"]["estado_reporte"];
          foto_path?: string | null;
          id?: string;
          local_id?: string;
          motivo?: string;
          orden_id?: string;
          resuelto_en?: string | null;
          texto?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "reportes_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reportes_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reportes_orden_id_fkey";
            columns: ["orden_id"];
            isOneToOne: true;
            referencedRelation: "ordenes";
            referencedColumns: ["id"];
          },
        ];
      };
      resenas: {
        Row: {
          autor: string;
          cliente_id: string;
          creado_en: string;
          estrellas: number;
          id: string;
          local_id: string;
          oculta: boolean;
          orden_id: string;
          reportada: boolean;
          respondida_en: string | null;
          respuesta: string | null;
          texto: string | null;
        };
        ComputedFields: never;
        Insert: {
          autor: string;
          cliente_id: string;
          creado_en?: string;
          estrellas: number;
          id?: string;
          local_id: string;
          oculta?: boolean;
          orden_id: string;
          reportada?: boolean;
          respondida_en?: string | null;
          respuesta?: string | null;
          texto?: string | null;
        };
        Update: {
          autor?: string;
          cliente_id?: string;
          creado_en?: string;
          estrellas?: number;
          id?: string;
          local_id?: string;
          oculta?: boolean;
          orden_id?: string;
          reportada?: boolean;
          respondida_en?: string | null;
          respuesta?: string | null;
          texto?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "resenas_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resenas_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "resenas_orden_id_fkey";
            columns: ["orden_id"];
            isOneToOne: true;
            referencedRelation: "ordenes";
            referencedColumns: ["id"];
          },
        ];
      };
      solicitudes_aliado: {
        Row: {
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_solicitud"];
          id: string;
          local_id: string | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          tipo: string;
          user_id: string;
          whatsapp: string;
          zona: string;
        };
        ComputedFields: never;
        Insert: {
          ciclo_cobro?: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en?: string;
          estado?: Database["public"]["Enums"]["estado_solicitud"];
          id?: string;
          local_id?: string | null;
          membresia?: Database["public"]["Enums"]["membresia"];
          nombre: string;
          tipo: string;
          user_id: string;
          whatsapp: string;
          zona: string;
        };
        Update: {
          ciclo_cobro?: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en?: string;
          estado?: Database["public"]["Enums"]["estado_solicitud"];
          id?: string;
          local_id?: string | null;
          membresia?: Database["public"]["Enums"]["membresia"];
          nombre?: string;
          tipo?: string;
          user_id?: string;
          whatsapp?: string;
          zona?: string;
        };
        Relationships: [
          {
            foreignKeyName: "solicitudes_aliado_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "solicitudes_aliado_local_id_fkey";
            columns: ["local_id"];
            isOneToOne: false;
            referencedRelation: "locales_publicos";
            referencedColumns: ["id"];
          },
        ];
      };
      tasas_bcv: {
        Row: {
          fecha: string;
          fuente: string;
          obtenida_en: string;
          valor: number;
        };
        ComputedFields: never;
        Insert: {
          fecha: string;
          fuente: string;
          obtenida_en?: string;
          valor: number;
        };
        Update: {
          fecha?: string;
          fuente?: string;
          obtenida_en?: string;
          valor?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      locales_publicos: {
        Row: {
          categoria: string;
          direccion: string;
          foto_url: string | null;
          logo_url: string | null;
          horario: string | null;
          id: string;
          lat: number | null;
          lng: number | null;
          nombre: string;
          rating: number | null;
          resenas: number | null;
          tipo: string;
          whatsapp: string | null;
          zona: string;
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      _calcular_periodo: {
        Args: { p_desde: string; p_hasta: string; p_local: string };
        Returns: {
          cajas: number;
          comision: number;
          creditos: number;
          membresia: number;
          total: number;
          vendido: number;
        }[];
      };
      _con_segundo_factor: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      _error: { Args: { p_mensaje: string }; Returns: undefined };
      _fin_periodo: {
        Args: {
          p_ciclo: Database["public"]["Enums"]["ciclo_cobro"];
          p_inicio: string;
        };
        Returns: string;
      };
      _inicio_periodo: {
        Args: {
          p_ciclo: Database["public"]["Enums"]["ciclo_cobro"];
          p_fecha: string;
        };
        Returns: string;
      };
      _liberar_orden: {
        Args: {
          p_orden: Omit<
            Database["public"]["Tables"]["ordenes"]["Row"],
            Database["public"]["Tables"]["ordenes"]["ComputedFields"]
          >;
        };
        Returns: undefined;
      };
      _nombre_corto: { Args: { p_user: string }; Returns: string };
      _nuevo_codigo: { Args: { p_local: string }; Returns: string };
      _requiere_admin: { Args: Record<PropertyKey, never>; Returns: string };
      _requiere_miembro: { Args: { p_local: string }; Returns: string };
      _requiere_usuario: { Args: Record<PropertyKey, never>; Returns: string };
      aceptar_terminos: { Args: { p_version: string }; Returns: undefined };
      actualizar_local: {
        Args: { p_cambios: Json; p_local: string };
        Returns: {
          categoria: string;
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          direccion: string;
          estado: Database["public"]["Enums"]["estado_local"];
          foto_url: string | null;
          logo_url: string | null;
          horario: string | null;
          id: string;
          lat: number | null;
          lng: number | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          pago_movil_banco: string | null;
          pago_movil_rif: string | null;
          pago_movil_telefono: string | null;
          tipo: string;
          titular: string | null;
          whatsapp: string | null;
          zelle_correo: string | null;
          zona: string;
        };
        SetofOptions: {
          from: "*";
          to: "locales";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      admin_equipo: {
        Args: Record<PropertyKey, never>;
        Returns: {
          con_segundo_factor: boolean;
          correo: string;
          id: string;
          nombre: string;
          soy_yo: boolean;
        }[];
      };
      admin_estados_cuenta: {
        Args: Record<PropertyKey, never>;
        Returns: {
          cajas: number;
          comision: number;
          creditos: number;
          desde: string;
          estado: Database["public"]["Enums"]["estado_cuenta_estado"];
          hasta: string;
          id: string;
          local_estado: Database["public"]["Enums"]["estado_local"];
          local_id: string;
          local_nombre: string;
          membresia: number;
          pago_metodo: Database["public"]["Enums"]["metodo_pago"];
          pago_referencia: string;
          pago_reportado_en: string;
          total: number;
          vence: string;
        }[];
      };
      admin_locales: {
        Args: Record<PropertyKey, never>;
        Returns: {
          categoria: string;
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          correo_dueno: string;
          creado_en: string;
          deuda: number;
          estado: Database["public"]["Enums"]["estado_local"];
          id: string;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          tipo: string;
          ventas_30d: number;
          whatsapp: string;
          zona: string;
        }[];
      };
      admin_moderar_resena: {
        Args: { p_ocultar: boolean; p_resena: string };
        Returns: undefined;
      };
      admin_historial: {
        Args: { p_tipo: string; p_id: string };
        Returns: { accion: string; motivo: string | null; admin: string; creado_en: string }[];
      };
      guardar_push_token: { Args: { p_token: string; p_plataforma?: string }; Returns: undefined };
      borrar_push_token: { Args: { p_token: string }; Returns: undefined };
      admin_fotos_local: {
        Args: { p_campo: string; p_local: string; p_url: string | null };
        Returns: undefined;
      };
      admin_suspender_usuario: {
        Args: { p_usuario: string; p_suspender: boolean; p_motivo: string };
        Returns: undefined;
      };
      admin_usuarios: {
        Args: { p_buscar?: string };
        Returns: {
          id: string;
          nombre: string | null;
          correo: string;
          creado_en: string;
          ultimo_acceso: string | null;
          ordenes: number;
          retiradas: number;
          sin_pagar: number;
          resenas: number;
          resenas_ocultas: number;
          reportes: number;
          es_admin: boolean;
          es_aliado: boolean;
          suspendido_en: string | null;
          motivo_suspension: string | null;
        }[];
      };
      admin_reiniciar_segundo_factor: {
        Args: { p_admin: string };
        Returns: undefined;
      };
      admin_reportes: {
        Args: Record<PropertyKey, never>;
        Returns: {
          cliente: string;
          correo_cliente: string;
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_reporte"];
          foto_path: string;
          id: string;
          local_id: string;
          local_nombre: string;
          motivo: string;
          orden_id: string;
          texto: string;
          total_usd: number;
        }[];
      };
      admin_resenas_reportadas: {
        Args: Record<PropertyKey, never>;
        Returns: {
          autor: string;
          creado_en: string;
          estrellas: number;
          id: string;
          local_nombre: string;
          respuesta: string;
          texto: string;
        }[];
      };
      admin_resolver_reporte: {
        Args: {
          p_reporte: string;
          p_solucion: Database["public"]["Enums"]["estado_reporte"];
        };
        Returns: undefined;
      };
      admin_resumen: {
        Args: Record<PropertyKey, never>;
        Returns: {
          estados_vencidos: number;
          locales_ocultos: number;
          pagos_reportados: number;
          reportes_en_revision: number;
          resenas_reportadas: number;
          solicitudes_pendientes: number;
          tasa_fecha: string;
          tasa_fuente: string;
          tasa_valor: number;
        }[];
      };
      admin_solicitudes: {
        Args: { p_estado?: Database["public"]["Enums"]["estado_solicitud"] };
        Returns: {
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          correo: string;
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_solicitud"];
          id: string;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          tipo: string;
          whatsapp: string;
          zona: string;
        }[];
      };
      aprobar_solicitud: {
        Args: { p_categoria: string; p_direccion: string; p_solicitud: string };
        Returns: {
          categoria: string;
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          direccion: string;
          estado: Database["public"]["Enums"]["estado_local"];
          foto_url: string | null;
          logo_url: string | null;
          horario: string | null;
          id: string;
          lat: number | null;
          lng: number | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          pago_movil_banco: string | null;
          pago_movil_rif: string | null;
          pago_movil_telefono: string | null;
          tipo: string;
          titular: string | null;
          whatsapp: string | null;
          zelle_correo: string | null;
          zona: string;
        };
        SetofOptions: {
          from: "*";
          to: "locales";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      archivar_plantilla: { Args: { p_plantilla: string }; Returns: undefined };
      borrar_mi_cuenta: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      calificar: {
        Args: { p_estrellas: number; p_orden: string; p_texto?: string };
        Returns: {
          autor: string;
          cliente_id: string;
          creado_en: string;
          estrellas: number;
          id: string;
          local_id: string;
          oculta: boolean;
          orden_id: string;
          reportada: boolean;
          respondida_en: string | null;
          respuesta: string | null;
          texto: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "resenas";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      cambiar_estado_local: {
        Args: {
          p_estado: Database["public"]["Enums"]["estado_local"];
          p_local: string;
        };
        Returns: undefined;
      };
      cancelar_apartado: { Args: { p_orden: string }; Returns: undefined };
      cancelar_publicacion: {
        Args: { p_publicacion: string };
        Returns: number;
      };
      cerrar_estados_cuenta: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      cfg: {
        Args: Record<PropertyKey, never>;
        Returns: {
          bloqueo_codigo_minutos: number;
          comision: number;
          credito_referido: number;
          dias_para_pagar: number;
          id: boolean;
          intentos_codigo_max: number;
          membresia_anual: number;
          membresia_mensual: number;
          minutos_apartado: number;
          referidos_activos: boolean;
          referidos_requieren_telefono: boolean;
          salvao_pago_movil_banco: string | null;
          salvao_pago_movil_rif: string | null;
          salvao_pago_movil_telefono: string | null;
          salvao_titular: string | null;
          salvao_zelle_correo: string | null;
          soporte_whatsapp: string | null;
          terminos_version: string;
        };
        SetofOptions: {
          from: "*";
          to: "config";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      confirmar_pago: {
        Args: { p_orden: string };
        Returns: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en: string | null;
          cliente_id: string | null;
          codigo_retiro: string | null;
          creado_en: string;
          credito_usado: number;
          entregada_en: string | null;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          local_id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          numero: number;
          pagada_en: string | null;
          pago_reportado_en: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        };
        SetofOptions: {
          from: "*";
          to: "ordenes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      confirmar_pago_estado_cuenta: {
        Args: { p_estado: string };
        Returns: undefined;
      };
      datos_pago_de_orden: { Args: { p_orden: string }; Returns: Json };
      datos_pago_salvao: { Args: Record<PropertyKey, never>; Returns: Json };
      entregar: {
        Args: { p_orden: string };
        Returns: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en: string | null;
          cliente_id: string | null;
          codigo_retiro: string | null;
          creado_en: string;
          credito_usado: number;
          entregada_en: string | null;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          local_id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          numero: number;
          pagada_en: string | null;
          pago_reportado_en: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        };
        SetofOptions: {
          from: "*";
          to: "ordenes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      enviar_solicitud: {
        Args: {
          p_ciclo: Database["public"]["Enums"]["ciclo_cobro"];
          p_membresia: Database["public"]["Enums"]["membresia"];
          p_nombre: string;
          p_tipo: string;
          p_whatsapp: string;
          p_zona: string;
        };
        Returns: {
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_solicitud"];
          id: string;
          local_id: string | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          tipo: string;
          user_id: string;
          whatsapp: string;
          zona: string;
        };
        SetofOptions: {
          from: "*";
          to: "solicitudes_aliado";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      es_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      es_dueno: { Args: { p_local: string }; Returns: boolean };
      es_miembro: { Args: { p_local: string }; Returns: boolean };
      expirar_apartados: { Args: Record<PropertyKey, never>; Returns: number };
      guardar_plantilla: {
        Args: {
          p_descripcion: string;
          p_fin: string;
          p_id: string;
          p_inicio: string;
          p_local: string;
          p_nombre: string;
          p_precio: number;
          p_precio_vitrina: number;
        };
        Returns: {
          activa: boolean;
          creado_en: string;
          descripcion: string;
          fin: string;
          id: string;
          inicio: string;
          local_id: string;
          nombre: string;
          precio: number;
          precio_vitrina: number;
        };
        SetofOptions: {
          from: "*";
          to: "plantillas";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      guardar_tasa_bcv: {
        Args: { p_fecha: string; p_fuente: string; p_valor: number };
        Returns: {
          fecha: string;
          fuente: string;
          obtenida_en: string;
          valor: number;
        };
        SetofOptions: {
          from: "*";
          to: "tasas_bcv";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      hoy_caracas: { Args: Record<PropertyKey, never>; Returns: string };
      marcar_no_retiradas: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      mi_local: {
        Args: { p_local: string };
        Returns: {
          categoria: string;
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          direccion: string;
          estado: Database["public"]["Enums"]["estado_local"];
          foto_url: string | null;
          logo_url: string | null;
          horario: string | null;
          id: string;
          lat: number | null;
          lng: number | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          pago_movil_banco: string | null;
          pago_movil_rif: string | null;
          pago_movil_telefono: string | null;
          tipo: string;
          titular: string | null;
          whatsapp: string | null;
          zelle_correo: string | null;
          zona: string;
        };
        SetofOptions: {
          from: "*";
          to: "locales";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      mi_resumen: { Args: Record<PropertyKey, never>; Returns: Json };
      mi_solicitud: {
        Args: Record<PropertyKey, never>;
        Returns: {
          ciclo_cobro: Database["public"]["Enums"]["ciclo_cobro"];
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_solicitud"];
          id: string;
          local_id: string | null;
          membresia: Database["public"]["Enums"]["membresia"];
          nombre: string;
          tipo: string;
          user_id: string;
          whatsapp: string;
          zona: string;
        };
        SetofOptions: {
          from: "*";
          to: "solicitudes_aliado";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      mis_locales: {
        Args: Record<PropertyKey, never>;
        Returns: {
          estado: Database["public"]["Enums"]["estado_local"];
          id: string;
          nombre: string;
          rol: Database["public"]["Enums"]["rol_local"];
        }[];
      };
      ordenes_del_local: {
        Args: { p_desde: string; p_local: string };
        Returns: {
          apartada_hasta: string;
          caja: string;
          cantidad: number;
          cliente: string;
          creado_en: string;
          entregada_en: string;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"];
          numero: number;
          pagada_en: string;
          pago_reportado_en: string;
          referencia: string;
          retiro_fin: string;
          retiro_inicio: string;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        }[];
      };
      periodo_actual: { Args: { p_local: string }; Returns: Json };
      programar_tasa_bcv: {
        Args: Record<PropertyKey, never>;
        Returns: undefined;
      };
      publicar: {
        Args: { p_cantidad: number; p_fecha: string; p_plantilla: string };
        Returns: {
          cancelada: boolean;
          cantidad: number;
          creado_en: string;
          descripcion: string;
          fecha: string;
          id: string;
          local_id: string;
          nombre: string;
          plantilla_id: string;
          precio: number;
          precio_vitrina: number;
          reservadas: number;
          retiro_fin: string;
          retiro_inicio: string;
        };
        SetofOptions: {
          from: "*";
          to: "publicaciones";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      rechazar_pago: {
        Args: { p_orden: string };
        Returns: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en: string | null;
          cliente_id: string | null;
          codigo_retiro: string | null;
          creado_en: string;
          credito_usado: number;
          entregada_en: string | null;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          local_id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          numero: number;
          pagada_en: string | null;
          pago_reportado_en: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        };
        SetofOptions: {
          from: "*";
          to: "ordenes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      rechazar_solicitud: { Args: { p_solicitud: string }; Returns: undefined };
      registrar_tasa_manual: {
        Args: { p_fecha: string; p_valor: number };
        Returns: {
          fecha: string;
          fuente: string;
          obtenida_en: string;
          valor: number;
        };
        SetofOptions: {
          from: "*";
          to: "tasas_bcv";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reportar_pago: {
        Args: {
          p_metodo: Database["public"]["Enums"]["metodo_pago"];
          p_orden: string;
          p_referencia: string;
        };
        Returns: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en: string | null;
          cliente_id: string | null;
          codigo_retiro: string | null;
          creado_en: string;
          credito_usado: number;
          entregada_en: string | null;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          local_id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          numero: number;
          pagada_en: string | null;
          pago_reportado_en: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        };
        SetofOptions: {
          from: "*";
          to: "ordenes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reportar_pago_estado_cuenta: {
        Args: {
          p_estado: string;
          p_metodo: Database["public"]["Enums"]["metodo_pago"];
          p_referencia: string;
        };
        Returns: {
          cajas: number;
          comision: number;
          creditos: number;
          desde: string;
          estado: Database["public"]["Enums"]["estado_cuenta_estado"];
          hasta: string;
          id: string;
          local_id: string;
          membresia: number;
          pagado_en: string | null;
          pago_metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          pago_referencia: string | null;
          pago_reportado_en: string | null;
          total: number;
          vence: string | null;
          vendido: number;
        };
        SetofOptions: {
          from: "*";
          to: "estados_cuenta";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reportar_problema: {
        Args: {
          p_foto_path?: string;
          p_motivo: string;
          p_orden: string;
          p_texto?: string;
        };
        Returns: {
          cliente_id: string;
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_reporte"];
          foto_path: string | null;
          id: string;
          local_id: string;
          motivo: string;
          orden_id: string;
          resuelto_en: string | null;
          texto: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "reportes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      reportar_resena: { Args: { p_resena: string }; Returns: undefined };
      reportes_del_local: {
        Args: { p_local: string };
        Returns: {
          caja: string;
          cliente: string;
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_reporte"];
          foto_path: string;
          id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"];
          motivo: string;
          numero: number;
          orden_id: string;
          resuelto_en: string;
          texto: string;
          total: number;
          total_bs: number;
        }[];
      };
      reservar: {
        Args: {
          p_cantidad: number;
          p_publicacion: string;
          p_usar_credito?: boolean;
        };
        Returns: {
          apartada_hasta: string;
          cantidad: number;
          cerrada_en: string | null;
          cliente_id: string | null;
          codigo_retiro: string | null;
          creado_en: string;
          credito_usado: number;
          entregada_en: string | null;
          estado: Database["public"]["Enums"]["estado_orden"];
          id: string;
          local_id: string;
          metodo: Database["public"]["Enums"]["metodo_pago"] | null;
          numero: number;
          pagada_en: string | null;
          pago_reportado_en: string | null;
          precio_unitario: number;
          publicacion_id: string;
          referencia: string | null;
          subtotal: number;
          tasa_bcv: number;
          tasa_fecha: string;
          total: number;
          total_bs: number;
        };
        SetofOptions: {
          from: "*";
          to: "ordenes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      resolver_reporte: {
        Args: {
          p_reporte: string;
          p_solucion: Database["public"]["Enums"]["estado_reporte"];
        };
        Returns: {
          cliente_id: string;
          creado_en: string;
          estado: Database["public"]["Enums"]["estado_reporte"];
          foto_path: string | null;
          id: string;
          local_id: string;
          motivo: string;
          orden_id: string;
          resuelto_en: string | null;
          texto: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "reportes";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      responder_resena: {
        Args: { p_resena: string; p_texto: string };
        Returns: {
          autor: string;
          cliente_id: string;
          creado_en: string;
          estrellas: number;
          id: string;
          local_id: string;
          oculta: boolean;
          orden_id: string;
          reportada: boolean;
          respondida_en: string | null;
          respuesta: string | null;
          texto: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "resenas";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      tasa_vigente: {
        Args: Record<PropertyKey, never>;
        Returns: {
          fecha: string;
          fuente: string;
          obtenida_en: string;
          valor: number;
        };
        SetofOptions: {
          from: "*";
          to: "tasas_bcv";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      top_del_mes: {
        Args: Record<PropertyKey, never>;
        Returns: {
          local_id: string;
          puesto: number;
          cajas: number;
          rating: number | null;
          resenas: number;
        }[];
      };
      usar_codigo_referido: { Args: { p_codigo: string }; Returns: undefined };
      validar_codigo: {
        Args: { p_codigo: string; p_local: string };
        Returns: Json;
      };
    };
    Enums: {
      ciclo_cobro: "quincenal" | "mensual";
      estado_cuenta_estado:
        | "abierto"
        | "por_pagar"
        | "pago_reportado"
        | "pagado"
        | "vencido";
      estado_local: "activo" | "oculto_por_pago" | "suspendido";
      estado_orden:
        | "apartada"
        | "por_confirmar"
        | "pagada"
        | "entregada"
        | "rechazada"
        | "expirada"
        | "no_retirada"
        | "cancelada_local";
      estado_reporte:
        | "abierto"
        | "repuesta"
        | "reembolsada"
        | "en_revision"
        | "cerrado";
      estado_solicitud: "pendiente" | "aprobada" | "rechazada";
      membresia: "mensual" | "anual";
      metodo_pago: "pago_movil" | "zelle";
      rol_local: "dueno" | "empleado";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      ciclo_cobro: ["quincenal", "mensual"],
      estado_cuenta_estado: [
        "abierto",
        "por_pagar",
        "pago_reportado",
        "pagado",
        "vencido",
      ],
      estado_local: ["activo", "oculto_por_pago", "suspendido"],
      estado_orden: [
        "apartada",
        "por_confirmar",
        "pagada",
        "entregada",
        "rechazada",
        "expirada",
        "no_retirada",
        "cancelada_local",
      ],
      estado_reporte: [
        "abierto",
        "repuesta",
        "reembolsada",
        "en_revision",
        "cerrado",
      ],
      estado_solicitud: ["pendiente", "aprobada", "rechazada"],
      membresia: ["mensual", "anual"],
      metodo_pago: ["pago_movil", "zelle"],
      rol_local: ["dueno", "empleado"],
    },
  },
} as const;
