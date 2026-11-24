import BlessMark from '@/components/BlessMark'

const DataLoader = ({ text = 'Cargando datos' }) => {
  return (
    <div className="data-loader">
      <div className="data-loader-orb">
        <span className="data-loader-ring" />
        <BlessMark size={38} className="bless-pulse" />
      </div>
      <span className="data-loader-text">{text}</span>
    </div>
  )
}

export default DataLoader
