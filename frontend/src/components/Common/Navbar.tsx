import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  List,
  ListItem,
  Spinner,
  Text,
  useDisclosure,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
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
  const query = searchTerm.trim()
  const showResults = query.length >= 2
  const { data, isFetching } = useQuery({
    queryKey: ["global-search", query],
    queryFn: () => SearchService.search({ q: query }),
    enabled: showResults,
  })

  return (
    <>
      <Flex py={8} gap={4} align="flex-start" flexWrap="wrap">
        <Box position="relative" w={{ base: "100%", md: "320px" }}>
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <Icon as={FaSearch} color="ui.dim" />
            </InputLeftElement>
            <Input
              type="text"
              placeholder="Search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              fontSize={{ base: "sm", md: "inherit" }}
              borderRadius="8px"
            />
          </InputGroup>
          {showResults && (
            <Box
              position="absolute"
              zIndex={10}
              mt={2}
              w="100%"
              bg="white"
              border="1px solid"
              borderColor="ui.secondary"
              borderRadius="8px"
              boxShadow="lg"
              overflow="hidden"
            >
              {isFetching ? (
                <Flex p={4} justify="center">
                  <Spinner size="sm" />
                </Flex>
              ) : data?.data.length ? (
                <List>
                  {data.data.map((result) => (
                    <ListItem key={`${result.type}-${result.id}`}>
                      <Flex
                        as={Link}
                        to={result.path}
                        p={3}
                        gap={3}
                        align="center"
                        _hover={{ bg: "ui.secondary" }}
                        onClick={() => setSearchTerm("")}
                      >
                        <Badge textTransform="capitalize">{result.type}</Badge>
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
                    </ListItem>
                  ))}
                </List>
              ) : (
                <Text p={4} color="ui.dim">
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
