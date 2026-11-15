
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "areas": {
                  Row: {
                    "district_id": number,"id": number,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "district_id": number,"id"?: never,"name": string
                  }
                  Update: {
                    "district_id"?: number,"id"?: never,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "areas_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_label": string | null,"at": string,"id": number,"ip": unknown,"new_data": Json | null,"note": string | null,"old_data": Json | null,"record_id": string | null,"table_name": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_label"?: string | null,"at"?: string,"id"?: never,"ip"?: unknown,"new_data"?: Json | null,"note"?: string | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_label"?: string | null,"at"?: string,"id"?: never,"ip"?: unknown,"new_data"?: Json | null,"note"?: string | null,"old_data"?: Json | null,"record_id"?: string | null,"table_name"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"blocked_contacts": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": number,"kind": string,"reason": string,"value": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: never,"kind": string,"reason": string,"value": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: never,"kind"?: string,"reason"?: string,"value"?: string
                  }
                  Relationships: [
                    
                  ]
                },"brands": {
                  Row: {
                    "active": boolean,"created_at": string,"id": number,"logo_url": string | null,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: never,"logo_url"?: string | null,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: never,"logo_url"?: string | null,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"categories": {
                  Row: {
                    "active": boolean,"code": string,"created_at": string,"group_label": string | null,"id": number,"intro": string | null,"name": string,"parent_id": number | null,"seo_title": string | null,"size_chart_url": string | null,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"created_at"?: string,"group_label"?: string | null,"id"?: never,"intro"?: string | null,"name": string,"parent_id"?: number | null,"seo_title"?: string | null,"size_chart_url"?: string | null,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"created_at"?: string,"group_label"?: string | null,"id"?: never,"intro"?: string | null,"name"?: string,"parent_id"?: number | null,"seo_title"?: string | null,"size_chart_url"?: string | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "categories_parent_id_fkey"
      columns: ["parent_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"category_size_sets": {
                  Row: {
                    "category_id": number,"size_set": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": number,"size_set": string,"sort_order"?: number
                  }
                  Update: {
                    "category_id"?: number,"size_set"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "category_size_sets_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "category_size_sets_size_set_fkey"
      columns: ["size_set"]
isOneToOne: false
      referencedRelation: "size_sets"
      referencedColumns: ["code"]
    }
                  ]
                },"colours": {
                  Row: {
                    "code": string,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "code"?: string,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"consignments": {
                  Row: {
                    "created_at": string,"created_by": string | null,"id": number,"note": string | null,"number": string,"origin_id": number | null,"received_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: never,"note"?: string | null,"number": string,"origin_id"?: number | null,"received_on"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"id"?: never,"note"?: string | null,"number"?: string,"origin_id"?: number | null,"received_on"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consignments_origin_id_fkey"
      columns: ["origin_id"]
isOneToOne: false
      referencedRelation: "origins"
      referencedColumns: ["id"]
    }
                  ]
                },"content_pages": {
                  Row: {
                    "body": string,"created_at": string,"id": number,"published": boolean,"slug": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"id"?: never,"published"?: boolean,"slug": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"id"?: never,"published"?: boolean,"slug"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"coupon_uses": {
                  Row: {
                    "coupon_id": number,"id": number,"order_id": number,"phone": string,"released_at": string | null,"used_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "coupon_id": number,"id"?: never,"order_id": number,"phone": string,"released_at"?: string | null,"used_at"?: string
                  }
                  Update: {
                    "coupon_id"?: number,"id"?: never,"order_id"?: number,"phone"?: string,"released_at"?: string | null,"used_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "coupon_uses_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "coupon_uses_order_fk"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"coupons": {
                  Row: {
                    "active": boolean,"code": string,"created_at": string,"ends_at": string | null,"id": number,"max_discount": number | null,"min_order": number | null,"per_phone_limit": number | null,"starts_at": string | null,"type": string,"usage_limit": number | null,"value": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"code": string,"created_at"?: string,"ends_at"?: string | null,"id"?: never,"max_discount"?: number | null,"min_order"?: number | null,"per_phone_limit"?: number | null,"starts_at"?: string | null,"type": string,"usage_limit"?: number | null,"value": number
                  }
                  Update: {
                    "active"?: boolean,"code"?: string,"created_at"?: string,"ends_at"?: string | null,"id"?: never,"max_discount"?: number | null,"min_order"?: number | null,"per_phone_limit"?: number | null,"starts_at"?: string | null,"type"?: string,"usage_limit"?: number | null,"value"?: number
                  }
                  Relationships: [
                    
                  ]
                },"customer_addresses": {
                  Row: {
                    "address": string | null,"area_id": number,"created_at": string,"district_id": number,"full_name": string,"id": number,"is_default": boolean,"label": string,"phone": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"area_id": number,"created_at"?: string,"district_id": number,"full_name": string,"id"?: never,"is_default"?: boolean,"label": string,"phone": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "address"?: string | null,"area_id"?: number,"created_at"?: string,"district_id"?: number,"full_name"?: string,"id"?: never,"is_default"?: boolean,"label"?: string,"phone"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_addresses_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_addresses_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "customer_addresses_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "email": string | null,"first_order_at": string,"full_name": string,"id": number,"last_order_at": string,"note": string | null,"phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "email"?: string | null,"first_order_at"?: string,"full_name": string,"id"?: never,"last_order_at"?: string,"note"?: string | null,"phone": string
                  }
                  Update: {
                    "email"?: string | null,"first_order_at"?: string,"full_name"?: string,"id"?: never,"last_order_at"?: string,"note"?: string | null,"phone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"delivery_zones": {
                  Row: {
                    "active": boolean,"charge": number,"free_over": number | null,"id": number,"is_default": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"charge": number,"free_over"?: number | null,"id"?: never,"is_default"?: boolean,"name": string
                  }
                  Update: {
                    "active"?: boolean,"charge"?: number,"free_over"?: number | null,"id"?: never,"is_default"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"districts": {
                  Row: {
                    "id": number,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: never,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"filter_groups": {
                  Row: {
                    "category_id": number,"id": number,"name": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": number,"id"?: never,"name": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "category_id"?: number,"id"?: never,"name"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "filter_groups_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"filter_options": {
                  Row: {
                    "group_id": number,"id": number,"label": string,"slug": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "group_id": number,"id"?: never,"label": string,"slug": string,"sort_order"?: number
                  }
                  Update: {
                    "group_id"?: number,"id"?: never,"label"?: string,"slug"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "filter_options_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "filter_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"hero_slides": {
                  Row: {
                    "active": boolean,"alt": string,"created_at": string,"desktop_focal_x": number,"desktop_focal_y": number,"desktop_image_url": string,"desktop_image_url_1280": string | null,"ends_at": string | null,"id": number,"link_url": string | null,"mobile_focal_x": number,"mobile_focal_y": number,"mobile_image_url": string,"mobile_image_url_720": string | null,"sort_order": number,"starts_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"alt": string,"created_at"?: string,"desktop_focal_x"?: number,"desktop_focal_y"?: number,"desktop_image_url": string,"desktop_image_url_1280"?: string | null,"ends_at"?: string | null,"id"?: never,"link_url"?: string | null,"mobile_focal_x"?: number,"mobile_focal_y"?: number,"mobile_image_url": string,"mobile_image_url_720"?: string | null,"sort_order"?: number,"starts_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"alt"?: string,"created_at"?: string,"desktop_focal_x"?: number,"desktop_focal_y"?: number,"desktop_image_url"?: string,"desktop_image_url_1280"?: string | null,"ends_at"?: string | null,"id"?: never,"link_url"?: string | null,"mobile_focal_x"?: number,"mobile_focal_y"?: number,"mobile_image_url"?: string,"mobile_image_url_720"?: string | null,"sort_order"?: number,"starts_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"home_category_cards": {
                  Row: {
                    "active": boolean,"category_id": number,"id": number,"image_url": string,"label": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"category_id": number,"id"?: never,"image_url": string,"label": string,"sort_order"?: number
                  }
                  Update: {
                    "active"?: boolean,"category_id"?: number,"id"?: never,"image_url"?: string,"label"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "home_category_cards_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"login_attempts": {
                  Row: {
                    "at": string,"email": string,"id": number,"ip": unknown,"succeeded": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"email": string,"id"?: never,"ip"?: unknown,"succeeded": boolean
                  }
                  Update: {
                    "at"?: string,"email"?: string,"id"?: never,"ip"?: unknown,"succeeded"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"order_channels": {
                  Row: {
                    "code": string,"label": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"label": string,"sort_order"?: number
                  }
                  Update: {
                    "code"?: string,"label"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"order_items": {
                  Row: {
                    "id": number,"image_url": string | null,"line_total": number,"order_id": number,"product_id": number | null,"product_name": string,"qty": number,"return_outcome": string | null,"size_label": string,"sku": string,"unit_price": number,"variant_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"image_url"?: string | null,"line_total": number,"order_id": number,"product_id"?: number | null,"product_name": string,"qty": number,"return_outcome"?: string | null,"size_label": string,"sku": string,"unit_price": number,"variant_id"?: number | null
                  }
                  Update: {
                    "id"?: never,"image_url"?: string | null,"line_total"?: number,"order_id"?: number,"product_id"?: number | null,"product_name"?: string,"qty"?: number,"return_outcome"?: string | null,"size_label"?: string,"sku"?: string,"unit_price"?: number,"variant_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "variants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_payments": {
                  Row: {
                    "amount": number,"created_at": string,"id": number,"method": string,"note": string | null,"order_id": number,"reference": string | null,"sender": string | null,"status": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"id"?: never,"method": string,"note"?: string | null,"order_id": number,"reference"?: string | null,"sender"?: string | null,"status"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"id"?: never,"method"?: string,"note"?: string | null,"order_id"?: number,"reference"?: string | null,"sender"?: string | null,"status"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_payments_method_fkey"
      columns: ["method"]
isOneToOne: false
      referencedRelation: "payment_methods"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "order_payments_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"changed_label": string | null,"id": number,"note": string | null,"order_id": number,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"changed_label"?: string | null,"id"?: never,"note"?: string | null,"order_id": number,"status": string
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"changed_label"?: string | null,"id"?: never,"note"?: string | null,"order_id"?: number,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "address": string | null,"admin_note": string | null,"area_id": number | null,"area_name": string,"cancel_reason": string | null,"cancelled_at": string | null,"channel": string,"confirmation_email_at": string | null,"confirmation_email_status": string | null,"confirmed_at": string | null,"counted_in_sales": boolean,"coupon_code": string | null,"coupon_id": number | null,"courier_name": string | null,"customer_id": number | null,"customer_name": string,"delivered_at": string | null,"delivery_charge": number,"discount": number,"district_id": number | null,"district_name": string,"due_amount": number | null,"email": string | null,"id": number,"idempotency_key": string | null,"ip": unknown,"note": string | null,"order_number": string,"paid_amount": number,"payment_method": string,"payment_status": string,"phone": string,"placed_at": string,"status": string,"subtotal": number,"total": number,"tracking_number": string | null,"tracking_url": string | null,"unverified": boolean,"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"admin_note"?: string | null,"area_id"?: number | null,"area_name": string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"channel"?: string,"confirmation_email_at"?: string | null,"confirmation_email_status"?: string | null,"confirmed_at"?: string | null,"counted_in_sales"?: boolean,"coupon_code"?: string | null,"coupon_id"?: number | null,"courier_name"?: string | null,"customer_id"?: number | null,"customer_name": string,"delivered_at"?: string | null,"delivery_charge": number,"discount"?: number,"district_id"?: number | null,"district_name": string,"due_amount"?: never,"email"?: string | null,"id"?: never,"idempotency_key"?: string | null,"ip"?: unknown,"note"?: string | null,"order_number": string,"paid_amount"?: number,"payment_method": string,"payment_status"?: string,"phone": string,"placed_at"?: string,"status"?: string,"subtotal": number,"total": number,"tracking_number"?: string | null,"tracking_url"?: string | null,"unverified"?: boolean,"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"admin_note"?: string | null,"area_id"?: number | null,"area_name"?: string,"cancel_reason"?: string | null,"cancelled_at"?: string | null,"channel"?: string,"confirmation_email_at"?: string | null,"confirmation_email_status"?: string | null,"confirmed_at"?: string | null,"counted_in_sales"?: boolean,"coupon_code"?: string | null,"coupon_id"?: number | null,"courier_name"?: string | null,"customer_id"?: number | null,"customer_name"?: string,"delivered_at"?: string | null,"delivery_charge"?: number,"discount"?: number,"district_id"?: number | null,"district_name"?: string,"due_amount"?: never,"email"?: string | null,"id"?: never,"idempotency_key"?: string | null,"ip"?: unknown,"note"?: string | null,"order_number"?: string,"paid_amount"?: number,"payment_method"?: string,"payment_status"?: string,"phone"?: string,"placed_at"?: string,"status"?: string,"subtotal"?: number,"total"?: number,"tracking_number"?: string | null,"tracking_url"?: string | null,"unverified"?: boolean,"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_channel_fkey"
      columns: ["channel"]
isOneToOne: false
      referencedRelation: "order_channels"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "orders_coupon_id_fkey"
      columns: ["coupon_id"]
isOneToOne: false
      referencedRelation: "coupons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customer_stats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_payment_method_fkey"
      columns: ["payment_method"]
isOneToOne: false
      referencedRelation: "payment_methods"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "orders_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"origins": {
                  Row: {
                    "id": number,"name": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: never,"name": string,"sort_order"?: number
                  }
                  Update: {
                    "id"?: never,"name"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"payment_methods": {
                  Row: {
                    "code": string,"enabled": boolean,"instructions": string | null,"label": string,"needs_payment_proof": boolean,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"enabled"?: boolean,"instructions"?: string | null,"label": string,"needs_payment_proof"?: boolean,"sort_order"?: number
                  }
                  Update: {
                    "code"?: string,"enabled"?: boolean,"instructions"?: string | null,"label"?: string,"needs_payment_proof"?: boolean,"sort_order"?: number
                  }
                  Relationships: [
                    
                  ]
                },"phone_change_requests": {
                  Row: {
                    "created_at": string,"id": number,"new_phone": string,"note": string | null,"old_phone": string,"reviewed_at": string | null,"reviewed_by": string | null,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"new_phone": string,"note"?: string | null,"old_phone": string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"new_phone"?: string,"note"?: string | null,"old_phone"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "phone_change_requests_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["user_id"]
    }
                  ]
                },"price_history": {
                  Row: {
                    "changed_at": string,"changed_by": string | null,"id": number,"new_compare": number | null,"new_price": number | null,"old_compare": number | null,"old_price": number | null,"product_id": number,"variant_id": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"new_compare"?: number | null,"new_price"?: number | null,"old_compare"?: number | null,"old_price"?: number | null,"product_id": number,"variant_id"?: number | null
                  }
                  Update: {
                    "changed_at"?: string,"changed_by"?: string | null,"id"?: never,"new_compare"?: number | null,"new_price"?: number | null,"old_compare"?: number | null,"old_price"?: number | null,"product_id"?: number,"variant_id"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "price_history_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "price_history_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "variants"
      referencedColumns: ["id"]
    }
                  ]
                },"product_filter_options": {
                  Row: {
                    "option_id": number,"product_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "option_id": number,"product_id": number
                  }
                  Update: {
                    "option_id"?: number,"product_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_filter_options_option_id_fkey"
      columns: ["option_id"]
isOneToOne: false
      referencedRelation: "filter_options"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_filter_options_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"product_images": {
                  Row: {
                    "alt": string,"blur_data_url": string | null,"created_at": string,"id": number,"position": number,"product_id": number,"url_1200": string,"url_400": string,"url_800": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt": string,"blur_data_url"?: string | null,"created_at"?: string,"id"?: never,"position": number,"product_id": number,"url_1200": string,"url_400": string,"url_800": string
                  }
                  Update: {
                    "alt"?: string,"blur_data_url"?: string | null,"created_at"?: string,"id"?: never,"position"?: number,"product_id"?: number,"url_1200"?: string,"url_400"?: string,"url_800"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_images_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "active": boolean,"brand_id": number | null,"category_id": number,"colour_code": string,"created_at": string,"deleted_at": string | null,"description": string | null,"id": number,"in_stock": boolean,"name": string,"old_price": number | null,"price": number,"product_code": string,"seo_description": string | null,"seo_title": string | null,"show_price": boolean,"size_chart_url": string | null,"size_set": string,"slug": string,"specs": NonNullable<Json>,"style_code": string,"style_number": number,"units_sold": number,"upcoming": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"brand_id"?: number | null,"category_id": number,"colour_code": string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"id"?: never,"in_stock"?: boolean,"name": string,"old_price"?: number | null,"price": number,"product_code": string,"seo_description"?: string | null,"seo_title"?: string | null,"show_price"?: boolean,"size_chart_url"?: string | null,"size_set": string,"slug": string,"specs"?: NonNullable<Json>,"style_code": string,"style_number": number,"units_sold"?: number,"upcoming"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"brand_id"?: number | null,"category_id"?: number,"colour_code"?: string,"created_at"?: string,"deleted_at"?: string | null,"description"?: string | null,"id"?: never,"in_stock"?: boolean,"name"?: string,"old_price"?: number | null,"price"?: number,"product_code"?: string,"seo_description"?: string | null,"seo_title"?: string | null,"show_price"?: boolean,"size_chart_url"?: string | null,"size_set"?: string,"slug"?: string,"specs"?: NonNullable<Json>,"style_code"?: string,"style_number"?: number,"units_sold"?: number,"upcoming"?: boolean,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "products_brand_id_fkey"
      columns: ["brand_id"]
isOneToOne: false
      referencedRelation: "brands"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "products_colour_code_fkey"
      columns: ["colour_code"]
isOneToOne: false
      referencedRelation: "colours"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "products_size_set_fkey"
      columns: ["size_set"]
isOneToOne: false
      referencedRelation: "size_sets"
      referencedColumns: ["code"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"deleted_at": string | null,"deleted_email": string | null,"full_name": string,"phone": string | null,"phone_required": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deleted_at"?: string | null,"deleted_email"?: string | null,"full_name": string,"phone"?: string | null,"phone_required"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"deleted_at"?: string | null,"deleted_email"?: string | null,"full_name"?: string,"phone"?: string | null,"phone_required"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"id": number,"last_success_at": string | null,"p256dh": string,"user_agent": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"id"?: never,"last_success_at"?: string | null,"p256dh": string,"user_agent"?: string | null,"user_id": string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"id"?: never,"last_success_at"?: string | null,"p256dh"?: string,"user_agent"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"rate_limit_hits": {
                  Row: {
                    "at": string,"bucket": string,"id": number,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "at"?: string,"bucket": string,"id"?: never,"key": string
                  }
                  Update: {
                    "at"?: string,"bucket"?: string,"id"?: never,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reserved_slugs": {
                  Row: {
                    "slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "slug": string
                  }
                  Update: {
                    "slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"roles": {
                  Row: {
                    "code": string,"description": string | null,"is_system": boolean,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"description"?: string | null,"is_system"?: boolean,"name": string
                  }
                  Update: {
                    "code"?: string,"description"?: string | null,"is_system"?: boolean,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"settings": {
                  Row: {
                    "description": string | null,"is_public": boolean,"key": string,"updated_at": string,"updated_by": string | null,"value": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "description"?: string | null,"is_public"?: boolean,"key": string,"updated_at"?: string,"updated_by"?: string | null,"value": NonNullable<Json>
                  }
                  Update: {
                    "description"?: string | null,"is_public"?: boolean,"key"?: string,"updated_at"?: string,"updated_by"?: string | null,"value"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"size_labels": {
                  Row: {
                    "label": string,"size_set": string,"sort_order": number
                  }
                  ComputedFields: never
                  Insert: {
                    "label": string,"size_set": string,"sort_order": number
                  }
                  Update: {
                    "label"?: string,"size_set"?: string,"sort_order"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "size_labels_size_set_fkey"
      columns: ["size_set"]
isOneToOne: false
      referencedRelation: "size_sets"
      referencedColumns: ["code"]
    }
                  ]
                },"size_sets": {
                  Row: {
                    "code": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code": string,"name": string
                  }
                  Update: {
                    "code"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff": {
                  Row: {
                    "active": boolean,"created_at": string,"email": string,"full_name": string,"last_seen_at": string | null,"sessions_revoked_at": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"email": string,"full_name": string,"last_seen_at"?: string | null,"sessions_revoked_at"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"email"?: string,"full_name"?: string,"last_seen_at"?: string | null,"sessions_revoked_at"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"staff_roles": {
                  Row: {
                    "granted_at": string,"granted_by": string | null,"role_code": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "granted_at"?: string,"granted_by"?: string | null,"role_code": string,"user_id": string
                  }
                  Update: {
                    "granted_at"?: string,"granted_by"?: string | null,"role_code"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "staff_roles_role_code_fkey"
      columns: ["role_code"]
isOneToOne: false
      referencedRelation: "roles"
      referencedColumns: ["code"]
    },{
      foreignKeyName: "staff_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "staff"
      referencedColumns: ["user_id"]
    }
                  ]
                },"stock_movements": {
                  Row: {
                    "consignment_id": number | null,"created_at": string,"created_by": string | null,"id": number,"order_id": number | null,"qty_change": number,"reason": string | null,"type": string,"units": number,"variant_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "consignment_id"?: number | null,"created_at"?: string,"created_by"?: string | null,"id"?: never,"order_id"?: number | null,"qty_change": number,"reason"?: string | null,"type": string,"units": number,"variant_id": number
                  }
                  Update: {
                    "consignment_id"?: number | null,"created_at"?: string,"created_by"?: string | null,"id"?: never,"order_id"?: number | null,"qty_change"?: number,"reason"?: string | null,"type"?: string,"units"?: number,"variant_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_movements_consignment_id_fkey"
      columns: ["consignment_id"]
isOneToOne: false
      referencedRelation: "consignments"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_order_fk"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_movements_variant_id_fkey"
      columns: ["variant_id"]
isOneToOne: false
      referencedRelation: "variants"
      referencedColumns: ["id"]
    }
                  ]
                },"style_counters": {
                  Row: {
                    "category_id": number,"last_number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id": number,"last_number"?: number
                  }
                  Update: {
                    "category_id"?: number,"last_number"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "style_counters_category_id_fkey"
      columns: ["category_id"]
isOneToOne: true
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"variants": {
                  Row: {
                    "active": boolean,"created_at": string,"id": number,"price_override": number | null,"product_id": number,"size_label": string,"sku": string,"sort_order": number,"stock_qty": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"id"?: never,"price_override"?: number | null,"product_id": number,"size_label": string,"sku": string,"sort_order"?: number,"stock_qty"?: number,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"id"?: never,"price_override"?: number | null,"product_id"?: number,"size_label"?: string,"sku"?: string,"sort_order"?: number,"stock_qty"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "variants_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"zone_mappings": {
                  Row: {
                    "area_id": number | null,"district_id": number,"id": number,"zone_id": number
                  }
                  ComputedFields: never
                  Insert: {
                    "area_id"?: number | null,"district_id": number,"id"?: never,"zone_id": number
                  }
                  Update: {
                    "area_id"?: number | null,"district_id"?: number,"id"?: never,"zone_id"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "zone_mappings_area_id_fkey"
      columns: ["area_id"]
isOneToOne: false
      referencedRelation: "areas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "zone_mappings_district_id_fkey"
      columns: ["district_id"]
isOneToOne: false
      referencedRelation: "districts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "zone_mappings_zone_id_fkey"
      columns: ["zone_id"]
isOneToOne: false
      referencedRelation: "delivery_zones"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            "customer_stats": {
                  Row: {
                    "blocked": boolean | null,"cancelled": number | null,"delivered": number | null,"email": string | null,"first_order_at": string | null,"full_name": string | null,"id": number | null,"last_order_at": string | null,"note": string | null,"orders": number | null,"phone": string | null,"returned": number | null,"total_spent": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "account_order":
{ Args: { "p_order_number": string }; Returns: Json
                           },
"account_orders":
{ Args: { "p_page"?: number }; Returns: Json
                           },
"adjust_stock":
{ Args: { "p_consignment_id"?: number,"p_qty_change": number,"p_reason": string,"p_type": string,"p_variant_id": number }; Returns: number
                           },
"admin_accounts":
{ Args: { "p_user_ids": (string)[] }; Returns: {
              "deleted_at": string,"email": string,"full_name": string,"phone": string,"user_id": string
            }[]
                           },
"admin_find_accounts":
{ Args: { "p_query": string }; Returns: {
              "created_at": string,"email": string,"full_name": string,"phone": string,"phone_required": boolean,"providers": (string)[],"user_id": string
            }[]
                           },
"admin_phone_requests":
{ Args: Record<PropertyKey, never>; Returns: {
              "created_at": string,"email": string,"full_name": string,"id": number,"new_phone": string,"old_phone": string,"user_id": string
            }[]
                           },
"admin_save_product":
{ Args: { "p": Json }; Returns: number
                           },
"auth_email_taken":
{ Args: { "p_email": string }; Returns: boolean
                           },
"cancel_phone_change":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"close_customer_account":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"complete_profile_phone":
{ Args: { "p_phone": string }; Returns: undefined
                           },
"create_customer_profile":
{ Args: { "p_full_name": string,"p_phone": string,"p_user_id": string }; Returns: undefined
                           },
"create_google_profile":
{ Args: { "p_full_name": string,"p_user_id": string }; Returns: undefined
                           },
"customer_login_email":
{ Args: { "p_phone": string }; Returns: string
                           },
"customer_phone_taken":
{ Args: { "p_phone": string }; Returns: boolean
                           },
"expire_unpaid_orders":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"get_customer_order":
{ Args: { "p_order_number": string,"p_phone": string }; Returns: Json
                           },
"get_variant_stock":
{ Args: { "p_product_id": number }; Returns: {
              "price": number,"size_label": string,"stock_qty": number,"variant_id": number
            }[]
                           },
"hook_before_user_created":
{ Args: { "event": Json }; Returns: Json
                           },
"is_staff_login":
{ Args: { "p_email"?: string,"p_user_id"?: string }; Returns: boolean
                           },
"log_out_all_staff":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"log_out_staff":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"next_style_number":
{ Args: { "p_category_id": number }; Returns: number
                           },
"order_risk":
{ Args: { "p_order_id": number }; Returns: Json
                           },
"place_order":
{ Args: { "p": Json }; Returns: Json
                           },
"quote_order":
{ Args: { "p_area_id"?: number,"p_coupon_code"?: string,"p_district_id"?: number,"p_items": Json,"p_phone"?: string }; Returns: Json
                           },
"rate_limit_count":
{ Args: { "p_bucket": string,"p_key": string }; Returns: number
                           },
"rate_limit_hit":
{ Args: { "p_bucket": string,"p_key": string,"p_record"?: boolean }; Returns: boolean
                           },
"record_order_email":
{ Args: { "p_order_number": string,"p_status": string }; Returns: undefined
                           },
"record_payment":
{ Args: { "p_amount": number,"p_method": string,"p_note"?: string,"p_order_id": number,"p_reference"?: string }; Returns: undefined
                           },
"record_staff_email":
{ Args: { "p_kind": string,"p_user_id": string }; Returns: undefined
                           },
"record_staff_login":
{ Args: { "p_email": string,"p_ip": unknown,"p_succeeded": boolean }; Returns: undefined
                           },
"refuse_google_sign_in":
{ Args: { "p_session_id": string,"p_user_id": string }; Returns: boolean
                           },
"release_phone":
{ Args: { "p_reason": string,"p_user_id": string }; Returns: string
                           },
"request_phone_change":
{ Args: { "p_phone": string }; Returns: undefined
                           },
"reset_staff_mfa":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"review_payment":
{ Args: { "p_approve": boolean,"p_note"?: string,"p_payment_id": number }; Returns: undefined
                           },
"review_phone_change":
{ Args: { "p_approve": boolean,"p_id": number,"p_note"?: string }; Returns: undefined
                           },
"save_push_subscription":
{ Args: { "p_auth": string,"p_endpoint": string,"p_p256dh": string,"p_user_agent"?: string }; Returns: undefined
                           },
"set_order_status":
{ Args: { "p_courier"?: Json,"p_note"?: string,"p_order_id": number,"p_return_lines"?: Json,"p_status": string }; Returns: undefined
                           },
"staff_login_locked":
{ Args: { "p_email": string,"p_ip": unknown }; Returns: boolean
                           },
"staff_mfa_status":
{ Args: Record<PropertyKey, never>; Returns: {
              "has_totp": boolean,"user_id": string
            }[]
                           },
"submit_payment":
{ Args: { "p_order_number": string,"p_phone": string,"p_reference": string,"p_sender": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
