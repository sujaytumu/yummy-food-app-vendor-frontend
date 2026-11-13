import React from 'react'
import ThemeToggle from '../../theme/ThemeToggle'

const NavBar = ({showLoginHandler, showRegisterHandler, showLogOut, logOutHandler}) => {
  
  const firmName = localStorage.getItem('firmName')

  return (
    <div className="navSection">
      
        <div className="company">
            <span className="wm">yummy<i aria-hidden="true" /></span>
            <span className="role">Vendor</span>
        </div>
        <div className="firmName">
            <h4>{firmName}</h4>
        </div>
        <div className="userAuth">
          <ThemeToggle />
          {!showLogOut ?  <>
           <span onClick={showLoginHandler}>Login / </span>
          <span onClick={showRegisterHandler}>Register</span>
          </> : <span onClick={logOutHandler}
          className='logout'
          >Logout</span>  }
          
        </div>
    </div>
  )
}

export default NavBar
