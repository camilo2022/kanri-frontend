import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { CCard } from '@coreui/react'
import { IoMdArrowDropright } from 'react-icons/io'

const Dashboard = () => {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch({ type: 'set', action: '' })
  }, [dispatch])

  return (
    <CCard className="mb-4 p-3 p-md-4 shadow-sm border-0 animate-fade-in">
      <div className="d-flex align-items-center">
        <IoMdArrowDropright className="text-kanri-red" size={35} />
        <span className="fw-bold fs-5 font-montserrat">Dashboard</span>
      </div>
    </CCard>
  )
}

export default Dashboard
