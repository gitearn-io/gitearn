import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  Spinner,
  Text,
  useDisclosure,
  useOutsideClick,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useRef, useState } from "react"
import { FaPlus, FaSearch } from "react-icons/fa"

import { SearchService } from "../../client"
import AddUser from "../Admin/AddUser"
import AddItem from "../Items/AddItem"

interface NavbarProps {
  type: string
}

const Navbar = ({ type }: NavbarProps) => {
  const addUserModal = useDisclosure()
  const addItemModal = useDisclosure()
  const [searchTerm, setSearchTerm] = useState("")
  const [showResults, setShowResults] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)
  const trimmedSearchTerm = searchTerm.trim()

  useOutsideClick({
    ref: searchRef,
    handler: () => setShowResults(false),
  })

  const { data: searchResults, isFetching } = useQuery({
    queryKey: ["global-search", trimmedSearchTerm],
    queryFn: () => SearchService.globalSearch({ q: trimmedSearchTerm }),
    enabled: trimmedSearchTerm.length >= 2,
  })

  const results = searchResults?.data ?? []

  return (
    <>
      <Flex py={8} gap={4} flexDir={{ base: "column", md: "row" }}>
        <Box ref={searchRef} position="relative" w={{ base: "100%", md: "sm" }}>
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <Icon as={FaSearch} color="ui.dim" />
            </InputLeftElement>
            <Input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value)
                setShowResults(true)
              }}
              onFocus={() => setShowResults(true)}
              fontSize={{ base: "sm", md: "inherit" }}
              borderRadius="8px"
            />
          </InputGroup>
          {showResults && trimmedSearchTerm.length >= 2 && (
            <Box
              bg="white"
              border="1px"
              borderColor="gray.200"
              borderRadius="8px"
              boxShadow="lg"
              mt={2}
              position="absolute"
              w="100%"
              zIndex={10}
            >
              {isFetching ? (
                <Flex align="center" gap={2} p={3}>
                  <Spinner size="sm" color="ui.main" />
                  <Text color="ui.dim" fontSize="sm">
                    Searching...
                  </Text>
                </Flex>
              ) : results.length > 0 ? (
                results.map((result) => (
                  <Flex
                    as={Link}
                    to={result.url}
                    key={`${result.type}-${result.id}`}
                    p={3}
                    gap={2}
                    align="center"
                    _hover={{ bg: "ui.secondary" }}
                    onClick={() => {
                      setSearchTerm("")
                      setShowResults(false)
                    }}
                  >
                    <Badge
                      colorScheme={result.type === "user" ? "purple" : "teal"}
                    >
                      {result.type}
                    </Badge>
                    <Box minW={0}>
                      <Text fontWeight="medium" noOfLines={1}>
                        {result.title}
                      </Text>
                      {result.subtitle && (
                        <Text color="ui.dim" fontSize="sm" noOfLines={1}>
                          {result.subtitle}
                        </Text>
                      )}
                    </Box>
                  </Flex>
                ))
              ) : (
                <Text color="ui.dim" fontSize="sm" p={3}>
                  No results found
                </Text>
              )}
            </Box>
          )}
        </Box>
        <Button
          variant="primary"
          gap={1}
          fontSize={{ base: "sm", md: "inherit" }}
          onClick={type === "User" ? addUserModal.onOpen : addItemModal.onOpen}
        >
          <Icon as={FaPlus} /> Add {type}
        </Button>
        <AddUser isOpen={addUserModal.isOpen} onClose={addUserModal.onClose} />
        <AddItem isOpen={addItemModal.isOpen} onClose={addItemModal.onClose} />
      </Flex>
    </>
  )
}

export default Navbar
