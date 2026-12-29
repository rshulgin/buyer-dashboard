import {
  formatEta,
  formatMoney,
  formatPositions,
  formatProductName,
  formatQuantity,
} from '../domain/format'
import { isMatched, type Order, type OrderItem, type ProcessingStage } from '../domain/order'
import type { OrderView } from '../domain/status'
import styles from './ItemsTable.module.css'

const SEARCHING = {
  look: 'searching',
  offer: 'Пока не подобран',
  note: 'Цена и срок отгрузки появятся после подбора',
}

/** Как выглядит неподобранная позиция на каждом этапе. look выбирает стиль строки. */
const UNMATCHED: Record<ProcessingStage, typeof SEARCHING> = {
  received: SEARCHING,
  matching: SEARCHING,
  decision: {
    look: 'unavailable',
    offer: 'Не нашли у поставщиков',
    note: 'Цены нет, ждём вашего решения',
  },
  confirmed: { look: 'excluded', offer: 'Не вошёл в заказ', note: 'В сумму и счёт не включён' },
}

/*
 * Роли указаны явно: на телефоне строки превращаются в карточки (display: grid),
 * и без ролей браузер перестаёт сообщать экранному диктору, что это таблица.
 */
export function ItemsTable({ order, total }: { order: Order; total: OrderView['total'] }) {
  return (
    <section className={styles.section} aria-labelledby="items-title">
      <h2 id="items-title" className={styles.heading}>
        {formatPositions(order.items.length)} в заявке
      </h2>
      <table className={styles.table} role="table" aria-labelledby="items-title">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              №
            </th>
            <th role="columnheader" scope="col">
              Вы просили
            </th>
            <th role="columnheader" scope="col">
              Предлагаем
            </th>
            <th role="columnheader" scope="col" className={styles.numeric}>
              Количество
            </th>
            <th role="columnheader" scope="col" className={styles.numeric}>
              Цена
            </th>
            <th role="columnheader" scope="col" className={styles.numeric}>
              Сумма
            </th>
            <th role="columnheader" scope="col">
              Отгрузка
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {order.items.map((item) => (
            <ItemRow key={item.id} item={item} processing={order.processing} />
          ))}
        </tbody>
        {total && (
          <tfoot role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row" colSpan={5}>
                {total.caption}
              </th>
              <td role="cell" className={styles.numeric}>
                {formatMoney(total.amount)}
              </td>
              <td role="cell" className={styles.filler} />
            </tr>
          </tfoot>
        )}
      </table>
    </section>
  )
}

function ItemRow({ item, processing }: { item: OrderItem; processing: ProcessingStage }) {
  const unmatched = UNMATCHED[processing]

  return (
    <tr role="row" data-look={isMatched(item) ? 'matched' : unmatched.look}>
      <td role="cell" className={styles.id}>
        {item.id}
      </td>
      <td role="cell" className={styles.requested} data-label="Вы просили">
        {formatProductName(item.requestedName)}
      </td>
      {isMatched(item) ? (
        <>
          <td role="cell" className={styles.offer} data-label="Предлагаем">
            <span className={styles.offerName}>{formatProductName(item.supplierName)}</span>
            <span className={styles.sku}>Артикул {item.supplierSku}</span>
          </td>
          <Quantity item={item} />
          <td role="cell" className={styles.price} data-label="Цена">
            {formatMoney(item.unitPrice)}
          </td>
          <td role="cell" className={styles.sum} data-label="Сумма">
            {formatMoney(item.lineTotal)}
          </td>
          <td role="cell" className={styles.eta} data-label="Отгрузка">
            {item.eta ? formatEta(item.eta) : 'Срок уточняем'}
          </td>
        </>
      ) : (
        <>
          <td role="cell" className={styles.offer} data-label="Предлагаем">
            <span className={styles.offerName}>{unmatched.offer}</span>
          </td>
          <Quantity item={item} />
          <td role="cell" className={styles.missing} colSpan={3}>
            {unmatched.note}
          </td>
        </>
      )}
    </tr>
  )
}

const Quantity = ({ item }: { item: OrderItem }) => (
  <td role="cell" className={styles.quantity} data-label="Количество">
    {formatQuantity(item.quantity, item.unit)}
  </td>
)
