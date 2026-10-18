# Documento de Diseño: Nuevas Herramientas Financieras, Exportador Institucional y Despacho Real de Newsletter

**Fecha**: 18 de Octubre de 2026  
**Proyecto**: Peso Argentino  
**Arquitectura**: Hexagonal, Total TypeScript (Matt Pocock), Clean Architecture, Vite + React + Express  

---

## 1. Visión General del Alcance

Este incremento evolutivo agrega cuatro capacidades estratégicas a la plataforma:
1. **Despacho Real de Newsletter Institucional**: Servicio de envío de correo electrónico corporativo (Resend / SMTP / Fallback local estructurado) + Descarga directa de ejemplar HTML/PDF.
2. **Calculadora de Arbitraje & Brechas Cambiarias**: Matriz cruzada de brechas en vivo (MEP, CCL, Cripto, Oficial, Blue) y simulador de rulos/canje cable con comisiones y parking.
3. **Proyector de Tasa Real (Lecaps vs Plazo Fijo vs Bonos CER/REM)**: Comparativa de retornos nominales y reales bajo la ecuación de Fisher para múltiples horizontes de inversión.
4. **Exportador de Reportes Institucionales**: Generación y descarga de Dossier Ejecutivo en PDF (print-ready institucional) y hojas tabulares en Excel / CSV con cotizaciones, tasas bancarias y bonos.

---

## 2. Arquitectura & Componentes

### 2.1 Backend (`server/`)
- **`server/src/modules/newsletter/EmailDispatcherService.ts`**:
  - Soporte para **Resend API** (`RESEND_API_KEY`) y fallback seguro sin bloqueo.
  - Generador de plantilla HTML corporativa responsive inline (estilizada, sin emojis informales, con tablas semánticas para clientes de correo como Gmail y Outlook).
- **Rutas de API REST v1**:
  - `POST /api/v1/newsletter/dispatch`: Despacho de ejemplar a una dirección con validación estricta de email.
  - `GET /api/v1/newsletter/download-html`: Descarga de informe en archivo HTML independiente.
  - `GET /api/v1/reports/export-csv`: Generación y descarga en streaming de archivo CSV multidimensional con cotizaciones, macro y tasas.

### 2.2 Frontend (`src/`)
- **Nuevo Feature: `src/features/financial-tools/`**:
  - `domain/`: Tipos inmutables de arbitraje, costos de ALyC, escenarios de inflación y proyecciones de tasa.
  - `presentation/ArbitrageCalculatorView.tsx`: Matriz interactiva de brechas, simulador de canje cable/MEP y rentabilidad neta.
  - `presentation/RealRateProjectorView.tsx`: Comparador gráfico y numérico de Lecaps vs Plazos Fijos vs Bonos CER vs inflación REM/INDEC.
  - `presentation/InstitutionalExportModal.tsx`: Modal con selector de período, formato (PDF Dossier vs Excel/CSV) y descarga directa.
- **Navegación (`src/core/ui/layout/SidebarNavigation.tsx` & `App.tsx`)**:
  - Nuevo ítem en menú lateral: **Herramientas Financieras** (`financial-tools`), con subítems `arbitrage`, `real-rate` y `dossier`.
  - Botón de acceso directo a "Exportar Dossier" en la cabecera superior y en el Dashboard.
- **Mejora en `NewsletterPreviewModal.tsx`**:
  - Botón "Despachar a mi correo" con feedback inmediato.
  - Botón "Descargar Informe (HTML / Imprimir PDF)".

---

## 3. Patrones de Código & Tipado Riguroso
- **Cero `any`**: Tipos estrictos `unknown`, predicates y validación de esquemas.
- **Inmutabilidad**: Todas las interfaces de dominio con modificadores `readonly`.
- **Value Objects**: Reutilización de `Money`, `Percentage` y `BasisPoints`.
- **Pruebas Unitarias Automatizadas (Vitest)**:
  - Tests para el motor de arbitraje cambiario (cálculo de canje cable y brechas cruzadas).
  - Tests para el proyector de tasa real con Ecuación de Fisher.
  - Tests para la generación de CSV y formateo corporativo.

---

## 4. Plan de Ejecución
1. Crear el servicio de despacho de correos en el backend y endpoints de exportación.
2. Implementar el dominio y lógica de cálculo financiero (Arbitraje y Tasa Real).
3. Construir los componentes de presentación interactivos con diseño visual premium.
4. Integrar la navegación lateral, atajos y modales de exportación y despacho.
5. Desarrollar suite de tests unitarios automatizados en Vitest y validar compilación estricta.
