import {
  ProductionOrder,
  DayOccupancy,
  Employee,
  SectorCapacity,
  AppNotification,
  OrderStatus,
} from '../types.ts';
import { diffDays, formatBrazilianDate } from './dateUtils.ts';

export function generateAutomatedNotifications(
  orders: ProductionOrder[],
  occupancy60Days: DayOccupancy[],
  employees: Employee[],
  sectors: SectorCapacity[],
  currentDateStr: string
): AppNotification[] {
  const notifications: AppNotification[] = [];

  // 1. Pedidos Atrasados (Data limite ou prazo prometido ultrapassado e não concluído)
  orders.forEach((order) => {
    if (order.status === OrderStatus.CONCLUIDO) return;

    const daysLate = diffDays(currentDateStr, order.limitDeadline || order.promisedDeadline);
    if (daysLate > 0) {
      notifications.push({
        id: `notif-late-${order.id}`,
        type: 'delay',
        title: `Pedido ${order.orderNumber} em atraso!`,
        message: `Cliente ${order.client} (${order.quantityPieces} peças) está atrasado há ${daysLate} dia(s). Prazo limite era ${formatBrazilianDate(order.limitDeadline)}.`,
        severity: 'danger',
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        orderId: order.id,
      });
    }
  });

  // 2. Pedidos que Vencem Hoje e Amanhã
  orders.forEach((order) => {
    if (order.status === OrderStatus.CONCLUIDO) return;

    const daysUntil = diffDays(order.promisedDeadline, currentDateStr);
    if (daysUntil === 0) {
      notifications.push({
        id: `notif-today-${order.id}`,
        type: 'expiring_today',
        title: `Pedido ${order.orderNumber} vence HOJE!`,
        message: `Cliente: ${order.client} | ${order.quantityPieces} peças (${order.type}). Status atual: ${order.status}.`,
        severity: 'warning',
        timestamp: 'Hoje',
        orderId: order.id,
      });
    } else if (daysUntil === 1) {
      notifications.push({
        id: `notif-tomorrow-${order.id}`,
        type: 'expiring_tomorrow',
        title: `Pedido ${order.orderNumber} vence amanhã`,
        message: `Prazo do cliente ${order.client} termina amanhã. Verificar fase de acabamento/expedição.`,
        severity: 'warning',
        timestamp: 'Amanhã',
        orderId: order.id,
      });
    }
  });

  // 3. Dias com Produção Acima de 90% ou Sobrecarregados (> 100%)
  occupancy60Days.forEach((day) => {
    if (day.overallPercentage > 100) {
      notifications.push({
        id: `notif-overload-${day.date}`,
        type: 'overloaded_day',
        title: `Dia Sobrecarregado: ${day.displayDate} (${day.overallPercentage}%)`,
        message: `A carga programada para ${day.dayOfWeek}, ${day.displayDate} ultrapassou o limite operacional! Gargalos: ${day.bottlenecks.join(', ')}.`,
        severity: 'danger',
        timestamp: day.displayDate,
        dateKey: day.date,
      });
    } else if (day.overallPercentage >= 90) {
      notifications.push({
        id: `notif-90-${day.date}`,
        type: 'occupancy_90',
        title: `Produção Crítica acima de 90%: ${day.displayDate}`,
        message: `Ocupação em ${day.overallPercentage}%. Resta pouca margem para encaixes sem gerar hora extra.`,
        severity: 'warning',
        timestamp: day.displayDate,
        dateKey: day.date,
      });
    }

    // 4. Setores Sobrecarregados naquele dia
    Object.values(day.sectors).forEach((sec) => {
      if (sec.isOverloaded) {
        notifications.push({
          id: `notif-sec-${sec.sectorKey}-${day.date}`,
          type: 'overloaded_sector',
          title: `Setor de ${sec.sectorName} sobrecarregado`,
          message: `Em ${day.displayDate}: Demanda de ${sec.used} ${sec.unit} para capacidade de ${sec.capacity} ${sec.unit} (${sec.percentage}%).`,
          severity: 'danger',
          timestamp: day.displayDate,
          dateKey: day.date,
        });
      }
    });
  });

  // 5. Funcionários Sobrecarregados
  // Se a carga diária exigida no setor supera a capacidade dos colaboradores ativos
  occupancy60Days.forEach((day) => {
    if (day.totalOrders > 0) {
      employees.forEach((emp) => {
        if (!emp.active) return;
        const sec = day.sectors[emp.sectorKey];
        if (sec && sec.percentage > 115) {
          notifications.push({
            id: `notif-emp-${emp.id}-${day.date}`,
            type: 'overloaded_employee',
            title: `Colaborador ${emp.name} sob alta pressão`,
            message: `O setor ${sec.sectorName} está em ${sec.percentage}%. Recomenda-se redistribuição ou auxílio na bancada.`,
            severity: 'warning',
            timestamp: day.displayDate,
            dateKey: day.date,
          });
        }
      });
    }
  });

  // Limita notificações a no máximo 15 mais críticas para não poluir
  return notifications.slice(0, 15);
}

export const generateNotifications = generateAutomatedNotifications;
